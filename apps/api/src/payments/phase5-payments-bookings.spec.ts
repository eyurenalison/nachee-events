import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
	FlutterwaveAdapter,
	PaystackAdapter,
} from "./payment-provider.adapter.js";
import { canTransitionPaymentStatus } from "./payment-state-machine.service.js";

describe("Phase 5 — Payment State Machine & Gateway Adapters", () => {
	it("enforces valid payment state transitions including late-success reconciliation", () => {
		expect(canTransitionPaymentStatus("created", "pending")).toBe(true);
		expect(canTransitionPaymentStatus("pending", "succeeded")).toBe(true);
		expect(canTransitionPaymentStatus("failed", "succeeded")).toBe(true); // late webhook
		expect(canTransitionPaymentStatus("succeeded", "refunded")).toBe(true);
		expect(canTransitionPaymentStatus("succeeded", "partially_refunded")).toBe(
			true,
		);
		expect(canTransitionPaymentStatus("refunded", "succeeded")).toBe(false);
		expect(canTransitionPaymentStatus("cancelled", "succeeded")).toBe(false);
	});

	it("verifies Paystack HMAC-SHA512 webhook signatures and rejects tampered payloads", () => {
		const secret = "sk_test_unit_secret_123";
		const adapter = new PaystackAdapter(secret);
		const rawBody = JSON.stringify({
			event: "charge.success",
			data: { reference: "NCH-1", amount: 500000, currency: "NGN" },
		});
		const validSig = createHmac("sha512", secret).update(rawBody).digest("hex");

		expect(adapter.verifyWebhookSignature(rawBody, validSig)).toBe(true);
		expect(adapter.verifyWebhookSignature(`${rawBody} `, validSig)).toBe(false);
		expect(adapter.verifyWebhookSignature(rawBody, "invalid")).toBe(false);
		expect(adapter.verifyWebhookSignature(rawBody, undefined)).toBe(false);
	});

	it("verifies Flutterwave verif-hash header strictly", () => {
		const adapter = new FlutterwaveAdapter(
			"FLWSECK_TEST_placeholder",
			"my_flw_webhook_secret",
		);
		expect(adapter.verifyWebhookSignature("{}", "my_flw_webhook_secret")).toBe(
			true,
		);
		expect(adapter.verifyWebhookSignature("{}", "wrong_hash")).toBe(false);
		expect(adapter.verifyWebhookSignature("{}", undefined)).toBe(false);
	});

	it("initializes and verifies sandbox checkouts cleanly without real charges", async () => {
		const paystack = new PaystackAdapter("sk_test_placeholder");
		const init = await paystack.initializeCheckout({
			reference: "NCH-TEST-01",
			amountMinor: 90_000_000,
			currency: "NGN",
			customerEmail: "guest@example.com",
			customerName: "Amaka Okafor",
		});
		expect(init.mode).toBe("sandbox_stub");
		expect(init.checkoutUrl).toContain("NCH-TEST-01");

		const verified = await paystack.verifyTransaction(
			"NCH-TEST-01",
			90_000_000,
			"NGN",
		);
		expect(verified.status).toBe("succeeded");
		expect(verified.amountMinor).toBe(90_000_000);
	});
});
