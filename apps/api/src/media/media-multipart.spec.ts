import {
	initMediaUploadSchema,
	initMultipartUploadSchema,
} from "@nachee/contracts";
import { describe, expect, it } from "vitest";
import { evaluateR2Quota, R2_FREE_CAP_BYTES } from "./media.controller.js";

describe("Media Multipart & Quick Upload Contract Regression Tests", () => {
	it("accepts ResumableVideoUploader private_source course video payloads (>50 MB, mp4/mov/webm/mkv)", () => {
		for (const mimeType of [
			"video/mp4",
			"video/quicktime",
			"video/webm",
			"video/x-matroska",
		] as const) {
			const parsed = initMultipartUploadSchema.safeParse({
				fileName: "module-1-luxury-wedding-planning.mp4",
				mimeType,
				sizeBytes: 350 * 1024 * 1024, // 350 MiB course video
				bucket: "private_source",
				altText: "module 1 luxury wedding planning",
			});
			expect(parsed.success).toBe(true);
		}
	});

	it("accepts public gallery video/image payloads in multipart/init", () => {
		const parsed = initMultipartUploadSchema.safeParse({
			fileName: "showreel-2026.mp4",
			mimeType: "video/mp4",
			sizeBytes: 120 * 1024 * 1024,
			bucket: "public",
			altText: "showreel 2026",
		});
		expect(parsed.success).toBe(true);
	});

	it("rejects unsupported executable MIME types and oversized (>2 GiB) files", () => {
		const badMime = initMultipartUploadSchema.safeParse({
			fileName: "malware.exe",
			mimeType: "application/x-msdownload",
			sizeBytes: 1024,
			bucket: "private_source",
		});
		expect(badMime.success).toBe(false);

		const oversized = initMultipartUploadSchema.safeParse({
			fileName: "huge-raw.mov",
			mimeType: "video/quicktime",
			sizeBytes: 3 * 1024 * 1024 * 1024,
			bucket: "private_source",
		});
		expect(oversized.success).toBe(false);
	});

	it("accepts Admin Media quick photo upload payload shape", () => {
		const parsed = initMediaUploadSchema.safeParse({
			fileName: "wedding-tablescape.jpg",
			mimeType: "image/jpeg",
			sizeBytes: 2 * 1024 * 1024,
			bucket: "public",
			altText: "wedding tablescape",
		});
		expect(parsed.success).toBe(true);
	});

	it("enforces the shared 10 GiB R2 cap with 70% and 85% alert thresholds", () => {
		expect(evaluateR2Quota(0, 100 * 1024 * 1024).alertLevel).toBe("ok");
		expect(
			evaluateR2Quota(Math.floor(R2_FREE_CAP_BYTES * 0.72), 0).alertLevel,
		).toBe("warning_70");
		expect(
			evaluateR2Quota(Math.floor(R2_FREE_CAP_BYTES * 0.88), 0).alertLevel,
		).toBe("critical_85");
		const over = evaluateR2Quota(R2_FREE_CAP_BYTES - 1024, 2048);
		expect(over.alertLevel).toBe("cap_reached");
		expect(over.uploadsAllowed).toBe(false);
	});
});
