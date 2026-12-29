import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymentProviderName = "paystack" | "flutterwave";

export interface InitializeCheckoutInput {
	reference: string;
	amountMinor: number;
	currency: string;
	customerEmail: string;
	customerName: string;
	callbackUrl?: string;
	metadata?: Record<string, unknown>;
}

export interface InitializeCheckoutResult {
	provider: PaymentProviderName;
	providerReference: string;
	checkoutUrl: string;
	mode: "live_api" | "sandbox_stub";
}

export interface VerifyPaymentResult {
	provider: PaymentProviderName;
	reference: string;
	status: "succeeded" | "pending" | "failed";
	amountMinor: number;
	currency: string;
	providerReference: string;
	rawSummary: Record<string, unknown>;
}

export interface RefundPaymentResult {
	provider: PaymentProviderName;
	providerRefundRef: string;
	status: "processing" | "succeeded" | "failed";
}

export interface PaymentProviderAdapter {
	readonly name: PaymentProviderName;
	initializeCheckout(
		input: InitializeCheckoutInput,
	): Promise<InitializeCheckoutResult>;
	verifyTransaction(
		reference: string,
		expectedAmountMinor: number,
		expectedCurrency: string,
	): Promise<VerifyPaymentResult>;
	verifyWebhookSignature(rawBody: string, signatureHeader?: string): boolean;
	createRefund(
		providerReference: string,
		amountMinor: number,
		reason: string,
	): Promise<RefundPaymentResult>;
}

function safeCompare(a: string, b: string): boolean {
	const bufA = Buffer.from(a);
	const bufB = Buffer.from(b);
	if (bufA.length !== bufB.length) return false;
	return timingSafeEqual(bufA, bufB);
}

/**
 * Paystack REST API adapter (https://api.paystack.co) with HMAC-SHA512 webhook verification.
 * Falls back cleanly to deterministic sandbox mode when PAYSTACK_SECRET_KEY is not configured.
 */
export class PaystackAdapter implements PaymentProviderAdapter {
	readonly name = "paystack" as const;

	constructor(private readonly secretKey = process.env.PAYSTACK_SECRET_KEY) {}

	async initializeCheckout(
		input: InitializeCheckoutInput,
	): Promise<InitializeCheckoutResult> {
		if (!this.secretKey || this.secretKey.startsWith("sk_test_placeholder")) {
			const target = String(input.metadata?.targetId ?? "");
			return {
				provider: "paystack",
				providerReference: `psk_sbx_${input.reference}`,
				checkoutUrl: `${input.callbackUrl ?? "/checkout/status"}?reference=${encodeURIComponent(input.reference)}&target=${encodeURIComponent(target)}&amount=${input.amountMinor}&currency=${encodeURIComponent(input.currency)}&provider=paystack&mode=sandbox`,
				mode: "sandbox_stub",
			};
		}

		const response = await fetch(
			"https://api.paystack.co/transaction/initialize",
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${this.secretKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					email: input.customerEmail,
					amount: input.amountMinor,
					currency: input.currency,
					reference: input.reference,
					callback_url: input.callbackUrl,
					metadata: input.metadata ?? {},
				}),
			},
		);

		const json = (await response.json()) as {
			status?: boolean;
			message?: string;
			data?: { authorization_url?: string; reference?: string };
		};
		if (!response.ok || !json.status || !json.data?.authorization_url) {
			throw new Error(
				json.message ?? `Paystack initialize failed (${response.status})`,
			);
		}

		return {
			provider: "paystack",
			providerReference: json.data.reference ?? input.reference,
			checkoutUrl: json.data.authorization_url,
			mode: "live_api",
		};
	}

	async verifyTransaction(
		reference: string,
		expectedAmountMinor: number,
		expectedCurrency: string,
	): Promise<VerifyPaymentResult> {
		if (!this.secretKey || this.secretKey.startsWith("sk_test_placeholder")) {
			return {
				provider: "paystack",
				reference,
				status: "succeeded",
				amountMinor: expectedAmountMinor,
				currency: expectedCurrency,
				providerReference: `psk_sbx_${reference}`,
				rawSummary: { mode: "sandbox_stub", gateway_response: "Approved" },
			};
		}

		const response = await fetch(
			`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
			{
				headers: {
					Authorization: `Bearer ${this.secretKey}`,
				},
			},
		);
		const json = (await response.json()) as {
			status?: boolean;
			data?: {
				status?: string;
				amount?: number;
				currency?: string;
				reference?: string;
				gateway_response?: string;
			};
		};
		if (!response.ok || !json.status || !json.data) {
			return {
				provider: "paystack",
				reference,
				status: "pending",
				amountMinor: 0,
				currency: expectedCurrency,
				providerReference: reference,
				rawSummary: { httpStatus: response.status },
			};
		}

		const mappedStatus =
			json.data.status === "success"
				? "succeeded"
				: json.data.status === "failed" || json.data.status === "abandoned"
					? "failed"
					: "pending";

		return {
			provider: "paystack",
			reference,
			status: mappedStatus,
			amountMinor: Number(json.data.amount ?? 0),
			currency: String(json.data.currency ?? expectedCurrency).toUpperCase(),
			providerReference: json.data.reference ?? reference,
			rawSummary: {
				gateway_response: json.data.gateway_response ?? null,
			},
		};
	}

	verifyWebhookSignature(rawBody: string, signatureHeader?: string): boolean {
		const secret = this.secretKey ?? process.env.PAYSTACK_WEBHOOK_SECRET;
		if (!secret || !signatureHeader) return false;
		const digest = createHmac("sha512", secret).update(rawBody).digest("hex");
		return safeCompare(digest, signatureHeader);
	}

	async createRefund(
		providerReference: string,
		amountMinor: number,
		reason: string,
	): Promise<RefundPaymentResult> {
		if (!this.secretKey || this.secretKey.startsWith("sk_test_placeholder")) {
			return {
				provider: "paystack",
				providerRefundRef: `psk_ref_${Date.now()}`,
				status: "succeeded",
			};
		}

		const response = await fetch("https://api.paystack.co/refund", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${this.secretKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				transaction: providerReference,
				amount: amountMinor,
				merchant_note: reason,
			}),
		});
		const json = (await response.json()) as {
			status?: boolean;
			data?: { id?: number | string };
		};
		return {
			provider: "paystack",
			providerRefundRef: String(json.data?.id ?? `psk_ref_${Date.now()}`),
			status: response.ok && json.status ? "processing" : "failed",
		};
	}
}

/**
 * Flutterwave v3 REST API adapter (https://api.flutterwave.com/v3) with verif-hash verification.
 */
export class FlutterwaveAdapter implements PaymentProviderAdapter {
	readonly name = "flutterwave" as const;

	constructor(
		private readonly secretKey = process.env.FLUTTERWAVE_SECRET_KEY,
		private readonly webhookHash = process.env.FLUTTERWAVE_WEBHOOK_HASH,
	) {}

	async initializeCheckout(
		input: InitializeCheckoutInput,
	): Promise<InitializeCheckoutResult> {
		if (
			!this.secretKey ||
			this.secretKey.startsWith("FLWSECK_TEST_placeholder")
		) {
			const target = String(input.metadata?.targetId ?? "");
			return {
				provider: "flutterwave",
				providerReference: `flw_sbx_${input.reference}`,
				checkoutUrl: `${input.callbackUrl ?? "/checkout/status"}?reference=${encodeURIComponent(input.reference)}&target=${encodeURIComponent(target)}&amount=${input.amountMinor}&currency=${encodeURIComponent(input.currency)}&provider=flutterwave&mode=sandbox`,
				mode: "sandbox_stub",
			};
		}

		const response = await fetch("https://api.flutterwave.com/v3/payments", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${this.secretKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				tx_ref: input.reference,
				amount: input.amountMinor / 100,
				currency: input.currency,
				redirect_url: input.callbackUrl,
				customer: {
					email: input.customerEmail,
					name: input.customerName,
				},
				meta: input.metadata ?? {},
			}),
		});

		const json = (await response.json()) as {
			status?: string;
			message?: string;
			data?: { link?: string };
		};
		if (!response.ok || json.status !== "success" || !json.data?.link) {
			throw new Error(
				json.message ?? `Flutterwave initialize failed (${response.status})`,
			);
		}

		return {
			provider: "flutterwave",
			providerReference: input.reference,
			checkoutUrl: json.data.link,
			mode: "live_api",
		};
	}

	async verifyTransaction(
		reference: string,
		expectedAmountMinor: number,
		expectedCurrency: string,
	): Promise<VerifyPaymentResult> {
		if (
			!this.secretKey ||
			this.secretKey.startsWith("FLWSECK_TEST_placeholder")
		) {
			return {
				provider: "flutterwave",
				reference,
				status: "succeeded",
				amountMinor: expectedAmountMinor,
				currency: expectedCurrency,
				providerReference: `flw_sbx_${reference}`,
				rawSummary: { mode: "sandbox_stub", processor_response: "Successful" },
			};
		}

		const response = await fetch(
			`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
			{
				headers: { Authorization: `Bearer ${this.secretKey}` },
			},
		);
		const json = (await response.json()) as {
			status?: string;
			data?: {
				status?: string;
				amount?: number;
				currency?: string;
				id?: number | string;
			};
		};
		if (!response.ok || json.status !== "success" || !json.data) {
			return {
				provider: "flutterwave",
				reference,
				status: "pending",
				amountMinor: 0,
				currency: expectedCurrency,
				providerReference: reference,
				rawSummary: { httpStatus: response.status },
			};
		}

		const mappedStatus =
			json.data.status === "successful"
				? "succeeded"
				: json.data.status === "failed"
					? "failed"
					: "pending";

		return {
			provider: "flutterwave",
			reference,
			status: mappedStatus,
			amountMinor: Math.round(Number(json.data.amount ?? 0) * 100),
			currency: String(json.data.currency ?? expectedCurrency).toUpperCase(),
			providerReference: String(json.data.id ?? reference),
			rawSummary: { status: json.data.status ?? null },
		};
	}

	verifyWebhookSignature(_rawBody: string, signatureHeader?: string): boolean {
		if (!this.webhookHash || !signatureHeader) return false;
		return safeCompare(this.webhookHash, signatureHeader);
	}

	async createRefund(
		providerReference: string,
		amountMinor: number,
		_reason: string,
	): Promise<RefundPaymentResult> {
		if (
			!this.secretKey ||
			this.secretKey.startsWith("FLWSECK_TEST_placeholder")
		) {
			return {
				provider: "flutterwave",
				providerRefundRef: `flw_ref_${Date.now()}`,
				status: "succeeded",
			};
		}

		const response = await fetch(
			`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(providerReference)}/refund`,
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${this.secretKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ amount: amountMinor / 100 }),
			},
		);
		const json = (await response.json()) as {
			status?: string;
			data?: { id?: number | string };
		};
		return {
			provider: "flutterwave",
			providerRefundRef: String(json.data?.id ?? `flw_ref_${Date.now()}`),
			status:
				response.ok && json.status === "success" ? "processing" : "failed",
		};
	}
}
