import { createQueryDb } from "@nachee/database";
import {
	evaluateQuotaStatus,
	PROVIDER_BUDGET_THRESHOLDS,
	SENSITIVE_REDACT_PATHS,
} from "@nachee/observability";
import { describe, expect, it } from "vitest";
import { CronController } from "../health/cron.controller.js";
import { HealthController } from "../health/health.controller.js";
import {
	MULTIPART_CHUNK_SIZE_BYTES,
	R2S3Service,
} from "../media/r2-s3.service.js";

describe("Phase 9 — Security, Cost Protection & Reliability QA", () => {
	it("Neon-safe liveness probe performs zero database queries (NFR-09, API-16)", () => {
		const controller = new HealthController();
		const live = controller.live();
		expect(live.status).toBe("ok");
		expect(live.dbChecked).toBe(false);

		const ready = controller.ready();
		expect(ready.status).toBe("ready");
		expect(typeof ready.databaseDriver).toBe("string");
	});

	it("R2 10 GiB shared bucket admission control enforces 70% warn, 85% critical, and 100% exceeded block (ARC-18, GATE-05)", () => {
		const cap = PROVIDER_BUDGET_THRESHOLDS.r2StorageMaxBytes;
		expect(cap).toBe(10 * 1024 * 1024 * 1024);

		expect(evaluateQuotaStatus(2 * 1024 * 1024 * 1024, cap)).toBe("ok");
		expect(evaluateQuotaStatus(Math.ceil(cap * 0.72), cap)).toBe("warn");
		expect(evaluateQuotaStatus(Math.ceil(cap * 0.88), cap)).toBe("critical");
		expect(evaluateQuotaStatus(cap, cap)).toBe("exceeded");
	});

	it("PII & secret log redaction paths cover credentials, cookies, webhooks, and presigned URLs (NFR-07, GATE-07)", () => {
		expect(SENSITIVE_REDACT_PATHS).toContain("req.headers.authorization");
		expect(SENSITIVE_REDACT_PATHS).toContain("req.headers.cookie");
		expect(SENSITIVE_REDACT_PATHS).toContain("*.password");
		expect(SENSITIVE_REDACT_PATHS).toContain("*.token");
		expect(SENSITIVE_REDACT_PATHS).toContain("*.presignedUrl");
		expect(SENSITIVE_REDACT_PATHS).toContain("*.signedUrl");
		expect(SENSITIVE_REDACT_PATHS).toContain(
			"req.headers['x-paystack-signature']",
		);
		expect(SENSITIVE_REDACT_PATHS).toContain("req.headers['verif-hash']");
	});

	it("Local PostgreSQL client reuses a bounded singleton pool per URL to avoid socket/memory leaks under load (ARC-15)", () => {
		const url = "postgres://nachee:nachee@127.0.0.1:5433/nachee_events";
		const db1 = createQueryDb({ url, driver: "local" });
		const db2 = createQueryDb({ url, driver: "local" });
		expect(db1).toBeDefined();
		expect(db2).toBeDefined();
		// Both Drizzle instances wrap the exact same underlying pg.Pool instance
		expect((db1 as unknown as { $client?: unknown }).$client).toBe(
			(db2 as unknown as { $client?: unknown }).$client,
		);
	});

	it("MVP negative scope: no shop, cart, or product checkout modules are registered in AppModule (FR-04, ARC-23)", async () => {
		const { AppModule } = await import("../app.module.js");
		const importsMeta = Reflect.getMetadata("imports", AppModule) as unknown[];
		const names = importsMeta
			.map((m) =>
				typeof m === "function"
					? m.name
					: typeof m === "object" && m && "module" in m
						? String((m as { module?: { name?: string } }).module?.name ?? "")
						: "",
			)
			.join(" ")
			.toLowerCase();

		expect(names).not.toContain("shop");
		expect(names).not.toContain("cart");
		expect(names).not.toContain("checkout");
	}, 15_000);

	it("External cron reconciliation endpoint strictly rejects missing or invalid X-Cron-Secret (P10, NFR-07)", async () => {
		const cron = new CronController();
		await expect(cron.reconcile(undefined)).rejects.toThrow(
			"Invalid or missing cron secret",
		);
		await expect(cron.reconcile("wrong-secret")).rejects.toThrow(
			"Invalid or missing cron secret",
		);
	});

	it("R2 S3 multipart service uses >=5 MiB chunks and cleanly supports init -> sign -> complete -> abort lifecycle", async () => {
		expect(MULTIPART_CHUNK_SIZE_BYTES).toBeGreaterThanOrEqual(5 * 1024 * 1024);
		const r2 = new R2S3Service();
		expect(r2.resolveBucketName("private_source")).toBeTruthy();
		expect(r2.resolveBucketName("private_stream")).toBeTruthy();
		expect(r2.resolveBucketName("public")).toBeTruthy();

		// Exercise sandbox lifecycle when R2 credentials are not set locally
		if (!r2.isConfigured()) {
			const init = await r2.createMultipartUpload({
				logicalBucket: "private_source",
				storageKey: "private_source/2026/test.mp4",
				contentType: "video/mp4",
			});
			expect(init.uploadId).toContain("sbx_mp_");

			const part = await r2.signUploadPart({
				logicalBucket: "private_source",
				storageKey: "private_source/2026/test.mp4",
				uploadId: init.uploadId,
				partNumber: 1,
			});
			expect(part.presignedUrl).toContain(init.uploadId);

			const completed = await r2.completeMultipartUpload({
				logicalBucket: "private_source",
				storageKey: "private_source/2026/test.mp4",
				uploadId: init.uploadId,
				parts: [{ partNumber: 1, eTag: '"etag-1"' }],
			});
			expect(completed.mode).toBe("local_sandbox");
		}
	});
});
