export interface ExtractedVideoMetadata {
	durationSeconds: number;
	durationMinutes: number;
	posterDataUrl: string | null;
	width: number;
	height: number;
}

/**
 * Extracts real duration and a crisp JPEG poster frame (~1.5s or 15% in,
 * avoiding black intro frames) directly from a local video File in the browser.
 */
export function extractVideoMetadata(
	file: File,
): Promise<ExtractedVideoMetadata> {
	return new Promise((resolve) => {
		if (!file.type.startsWith("video/")) {
			resolve({
				durationSeconds: 0,
				durationMinutes: 1,
				posterDataUrl: null,
				width: 0,
				height: 0,
			});
			return;
		}

		const objectUrl = URL.createObjectURL(file);
		const video = document.createElement("video");
		video.preload = "auto";
		video.muted = true;
		video.playsInline = true;
		video.crossOrigin = "anonymous";

		let settled = false;
		const finish = (result: ExtractedVideoMetadata) => {
			if (settled) return;
			settled = true;
			URL.revokeObjectURL(objectUrl);
			video.removeAttribute("src");
			video.load();
			resolve(result);
		};

		// Safety timeout so unreadable codecs never hang the uploader
		const timeout = window.setTimeout(() => {
			finish({
				durationSeconds: Number.isFinite(video.duration) ? video.duration : 0,
				durationMinutes: Math.max(
					1,
					Math.round(
						(Number.isFinite(video.duration) ? video.duration : 60) / 60,
					),
				),
				posterDataUrl: null,
				width: video.videoWidth || 0,
				height: video.videoHeight || 0,
			});
		}, 6000);

		video.onerror = () => {
			window.clearTimeout(timeout);
			finish({
				durationSeconds: 0,
				durationMinutes: 1,
				posterDataUrl: null,
				width: 0,
				height: 0,
			});
		};

		video.onloadedmetadata = () => {
			const dur = Number.isFinite(video.duration) ? video.duration : 0;
			const seekTo = dur > 0 ? Math.min(1.5, Math.max(0.2, dur * 0.15)) : 0.2;
			try {
				video.currentTime = seekTo;
			} catch {
				window.clearTimeout(timeout);
				finish({
					durationSeconds: dur,
					durationMinutes: Math.max(1, Math.round(dur / 60)),
					posterDataUrl: null,
					width: video.videoWidth || 0,
					height: video.videoHeight || 0,
				});
			}
		};

		video.onseeked = () => {
			window.clearTimeout(timeout);
			const dur = Number.isFinite(video.duration) ? video.duration : 0;
			const vw = video.videoWidth || 640;
			const vh = video.videoHeight || 360;
			let posterDataUrl: string | null = null;
			try {
				const maxW = 640;
				const scale = Math.min(1, maxW / vw);
				const canvas = document.createElement("canvas");
				canvas.width = Math.max(1, Math.round(vw * scale));
				canvas.height = Math.max(1, Math.round(vh * scale));
				const ctx = canvas.getContext("2d");
				if (ctx) {
					ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
					posterDataUrl = canvas.toDataURL("image/jpeg", 0.82);
				}
			} catch {
				posterDataUrl = null;
			}

			finish({
				durationSeconds: dur,
				durationMinutes: Math.max(1, Math.round(dur / 60)),
				posterDataUrl,
				width: vw,
				height: vh,
			});
		};

		video.src = objectUrl;
	});
}

export interface PreparedCaptionTrack {
	fileName: string;
	vttUrl: string;
	cueCount: number;
	convertedFromSrt: boolean;
}

/**
 * Converts SubRip (.srt) text into standard WebVTT (.vtt) format.
 */
export function convertSrtToVtt(raw: string): string {
	const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
	if (normalized.startsWith("WEBVTT")) {
		return normalized;
	}
	const body = normalized
		// Convert comma milliseconds (00:00:01,250 --> 00:00:04,500) to dot (00:00:01.250 --> 00:00:04.500)
		.replace(
			/(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g,
			"$1.$2 --> $3.$4",
		);
	return `WEBVTT\n\n${body}\n`;
}

/**
 * Reads a .vtt or .srt subtitle file, converts .srt -> WebVTT automatically,
 * counts cues, and returns a playable text/vtt Blob URL.
 */
export async function prepareCaptionFile(
	file: File,
): Promise<PreparedCaptionTrack> {
	const text = await file.text();
	const isSrt =
		file.name.toLowerCase().endsWith(".srt") ||
		!text.trim().startsWith("WEBVTT");
	const vttText = isSrt ? convertSrtToVtt(text) : text;
	const cueCount = (vttText.match(/-->/g) ?? []).length;
	const vttBlob = new Blob([vttText], { type: "text/vtt;charset=utf-8" });
	const vttUrl = URL.createObjectURL(vttBlob);
	const cleanName = isSrt ? file.name.replace(/\.srt$/i, ".vtt") : file.name;

	return {
		fileName: cleanName,
		vttUrl,
		cueCount,
		convertedFromSrt: isSrt,
	};
}
