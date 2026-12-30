import {
	ALLOWED_CAMPAIGN_SEGMENTS,
	createCampaignSchema,
	isDisallowedShopSegment,
} from "@nachee/contracts";
import {
	evaluateQuotaStatus,
	PROVIDER_BUDGET_THRESHOLDS,
	SENSITIVE_REDACT_PATHS,
} from "@nachee/observability";
import { describe, expect, it } from "vitest";

describe("Phase 8 — Notifications, Segmentation & Observability", () => {
	it("allows approved MVP segments and explicitly rejects shop/order segmentation", () => {
		expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("learners");
		expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("cohorts");
		expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("events");
		expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("enquiries");
		expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("booking_clients");

		expect(isDisallowedShopSegment("shop_customers")).toBe(true);
		expect(isDisallowedShopSegment("order_buyers")).toBe(true);
		expect(isDisallowedShopSegment("cohorts")).toBe(false);

		const bad = createCampaignSchema.safeParse({
			name: "Shop promo",
			segmentType: "shop_customers",
			subject: "Buy cakes",
			bodyMarkdown: "Not allowed in MVP",
		});
		expect(bad.success).toBe(false);
	});

	it("redacts sensitive credentials, tokens, cookies, and presigned URLs in Pino config", () => {
		expect(SENSITIVE_REDACT_PATHS).toContain("req.headers.authorization");
		expect(SENSITIVE_REDACT_PATHS).toContain("req.headers.cookie");
		expect(SENSITIVE_REDACT_PATHS).toContain("presignedUrl");
		expect(SENSITIVE_REDACT_PATHS).toContain("password");
		expect(SENSITIVE_REDACT_PATHS).toContain("cardNumber");
	});

	it("evaluates 70% warn, 85% critical, and 100% exceeded thresholds for the 10 GiB R2 cap", () => {
		const cap = PROVIDER_BUDGET_THRESHOLDS.r2StorageMaxBytes;
		expect(evaluateQuotaStatus(cap * 0.4, cap)).toBe("ok");
		expect(evaluateQuotaStatus(cap * 0.72, cap)).toBe("warn");
		expect(evaluateQuotaStatus(cap * 0.88, cap)).toBe("critical");
		expect(evaluateQuotaStatus(cap * 1.02, cap)).toBe("exceeded");
	});
});
