import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * On-demand Cloud Run Job entrypoint (P07-T05).
 * Reads validated job metadata from env, runs FFprobe to decide stream-copy vs. 720p max HLS transcode,
 * and reports status via authenticated idempotent callback. Never runs locally for production media.
 */
async function probeSource(inputPath) {
	const { stdout } = await execFileAsync("ffprobe", [
		"-v",
		"quiet",
		"-print_format",
		"json",
		"-show_streams",
		"-show_format",
		inputPath,
	]);
	const parsed = JSON.parse(stdout);
	const video = (parsed.streams ?? []).find((s) => s.codec_type === "video");
	const audio = (parsed.streams ?? []).find((s) => s.codec_type === "audio");
	return {
		videoCodec: video?.codec_name ?? "unknown",
		audioCodec: audio?.codec_name ?? "unknown",
		height: Number(video?.height ?? 0),
		durationSeconds: Math.round(Number(parsed.format?.duration ?? 0)),
	};
}

async function sendCallback(payload) {
	const callbackUrl = process.env.TRANSCODER_CALLBACK_URL;
	const token = process.env.TRANSCODER_CALLBACK_SECRET;
	if (!callbackUrl) return;
	await fetch(callbackUrl, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...(token ? { "x-transcoder-token": token } : {}),
		},
		body: JSON.stringify(payload),
	});
}

async function main() {
	const jobId = process.env.TRANSCODE_JOB_ID;
	const inputPath = process.env.TRANSCODE_INPUT_PATH;
	const outputDir = process.env.TRANSCODE_OUTPUT_DIR ?? "/tmp/nachee-work/out";

	if (!jobId || !inputPath) {
		console.error("Missing TRANSCODE_JOB_ID or TRANSCODE_INPUT_PATH.");
		process.exit(1);
	}

	try {
		const probe = await probeSource(inputPath);
		const canStreamCopy =
			probe.videoCodec === "h264" &&
			probe.audioCodec === "aac" &&
			probe.height > 0 &&
			probe.height <= 720;

		const ffmpegArgs = canStreamCopy
			? [
					"-i",
					inputPath,
					"-c",
					"copy",
					"-hls_time",
					"6",
					"-hls_playlist_type",
					"vod",
					`${outputDir}/720p.m3u8`,
				]
			: [
					"-i",
					inputPath,
					"-vf",
					"scale=-2:min(720\\,ih)",
					"-c:v",
					"libx264",
					"-preset",
					"veryfast",
					"-crf",
					"23",
					"-c:a",
					"aac",
					"-b:a",
					"128k",
					"-hls_time",
					"6",
					"-hls_playlist_type",
					"vod",
					`${outputDir}/720p.m3u8`,
				];

		await execFileAsync("ffmpeg", ffmpegArgs);

		await sendCallback({
			jobId,
			status: "ready",
			probeSummary: {
				...probe,
				strategy: canStreamCopy ? "stream_copy" : "transcode_720p",
			},
			outputRenditions: [
				{
					profileCode: "720p_mvp",
					height: Math.min(720, probe.height || 720),
					manifestKey: `hls/${jobId}/720p.m3u8`,
					advertisedInMvp: true,
				},
			],
		});
	} catch (err) {
		await sendCallback({
			jobId,
			status: "failed",
			errorMessage: err instanceof Error ? err.message : String(err),
		});
		process.exit(1);
	}
}

await main();
