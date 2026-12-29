import {
	DEFAULT_ENCODING_PROFILES,
	decideTranscodeStrategy,
} from "@nachee/contracts";
import { describe, expect, it } from "vitest";

describe("Phase 7 — Intelligent Video Transcode Decision & MVP 720p Policy", () => {
	it("stream-copies compliant <= 720p H.264/AAC sources without re-encoding", () => {
		const decision = decideTranscodeStrategy({
			videoCodec: "h264",
			audioCodec: "aac",
			height: 720,
			bitrateKbps: 2200,
		});
		expect(decision.action).toBe("stream_copy");
		expect(decision.targetMaxHeight).toBe(720);
	});

	it("transcodes 1080p and 4K sources down to max 720p HLS", () => {
		const from1080 = decideTranscodeStrategy({
			videoCodec: "h264",
			audioCodec: "aac",
			height: 1080,
		});
		expect(from1080.action).toBe("transcode_720p");
		expect(from1080.targetMaxHeight).toBe(720);

		const from4k = decideTranscodeStrategy({
			videoCodec: "hevc",
			audioCodec: "aac",
			height: 2160,
		});
		expect(from4k.action).toBe("transcode_720p");
		expect(from4k.targetMaxHeight).toBe(720);
	});

	it("advertises only a single 720p rendition in MVP while preserving disabled future ABR profiles", () => {
		const active = DEFAULT_ENCODING_PROFILES.filter((p) => p.enabledForMvp);
		const future = DEFAULT_ENCODING_PROFILES.filter((p) => !p.enabledForMvp);

		expect(active).toHaveLength(1);
		expect(active[0]?.code).toBe("720p_mvp");
		expect(active[0]?.maxHeight).toBe(720);
		expect(future.map((p) => p.maxHeight)).toEqual([360, 480, 1080]);
	});
});
