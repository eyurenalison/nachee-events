import { randomBytes } from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	bookings,
	createQueryDb,
	effectReceipts,
	eq,
	invoices,
	notifications,
	outboxEvents,
	paymentAllocations,
	paymentAttempts,
	paymentIntents,
	refunds,
	webhookInbox,
} from "@nachee/database";
import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from "@nestjs/common";
import {
	FlutterwaveAdapter,
	type PaymentProviderAdapter,
	type PaymentProviderName,
	PaystackAdapter,
} from "./payment-provider.adapter.js";

const ALLOWED_TRANSITIONS: Record<string, readonly string[]> = {
	created: ["pending", "succeeded", "failed", "cancelled"],
	pending: ["succeeded", "failed", "cancelled"],
	succeeded: ["partially_refunded", "refunded", "disputed"],
	partially_refunded: ["refunded", "disputed"],
	failed: ["pending", "succeeded"], // late success reconciliation allowed
	cancelled: [],
	refunded: [],
	disputed: ["succeeded", "refunded"],
};

export function canTransitionPaymentStatus(from: string, to: string): boolean {
	if (from === to) return true;
	return (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}

@Injectable()
export class PaymentStateMachineService {
	private readonly adapters: Record<
		PaymentProviderName,
		PaymentProviderAdapter
	>;

	constructor() {
		this.adapters = {
			paystack: new PaystackAdapter(),
			flutterwave: new FlutterwaveAdapter(),
		};
	}

	getAdapter(provider: PaymentProviderName): PaymentProviderAdapter {
		return this.adapters[provider];
	}

	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	/**
	 * Idempotent checkout initialization (FR-18, P05-T02).
	 * Same idempotencyKey returns the existing intent without creating duplicate charges.
	 */
	async initializeIntent(input: {
		idempotencyKey: string;
		purpose: string;
		targetId: string;
		customerEmail: string;
		customerName: string;
		amountMinor: number;
		currency: string;
		provider: PaymentProviderName;
		callbackUrl?: string;
		metadata?: Record<string, unknown>;
	}) {
		const db = this.getDb();

		const [existing] = await db
			.select()
			.from(paymentIntents)
			.where(eq(paymentIntents.idempotencyKey, input.idempotencyKey));
		if (existing) {
			return { intent: existing, replayed: true };
		}

		const reference = `NCH-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
		const adapter = this.getAdapter(input.provider);

		const checkout = await adapter.initializeCheckout({
			reference,
			amountMinor: input.amountMinor,
			currency: input.currency,
			customerEmail: input.customerEmail,
			customerName: input.customerName,
			callbackUrl: input.callbackUrl,
			metadata: {
				purpose: input.purpose,
				targetId: input.targetId,
				...(input.metadata ?? {}),
			},
		});

		const [created] = await db
			.insert(paymentIntents)
			.values({
				idempotencyKey: input.idempotencyKey,
				reference,
				purpose: input.purpose,
				targetId: input.targetId,
				customerEmail: input.customerEmail,
				customerName: input.customerName,
				amountMinor: input.amountMinor,
				currency: input.currency,
				provider: input.provider,
				status: "pending",
				providerCheckoutUrl: checkout.checkoutUrl,
				providerReference: checkout.providerReference,
				metadataJson: input.metadata ?? {},
			})
			.returning();

		if (created) {
			await db.insert(paymentAttempts).values({
				paymentIntentId: created.id,
				provider: input.provider,
				attemptReference: `${reference}-ATT-1`,
				status: "pending",
				gatewaySummaryJson: { mode: checkout.mode },
			});
		}

		return { intent: created, replayed: false };
	}

	/**
	 * Raw signed webhook capture + deduplicated inbox processing (GATE-08, GATE-09).
	 */
	async handleProviderWebhook(params: {
		provider: PaymentProviderName;
		rawBody: string;
		signatureHeader?: string;
		payload: Record<string, unknown>;
		skipSignatureForTest?: boolean;
	}) {
		const adapter = this.getAdapter(params.provider);
		const verified =
			params.skipSignatureForTest ||
			adapter.verifyWebhookSignature(params.rawBody, params.signatureHeader);
		if (!verified) {
			throw new UnauthorizedException(
				`Invalid ${params.provider} webhook signature`,
			);
		}

		const data = (params.payload.data ?? {}) as Record<string, unknown>;
		const eventType = String(params.payload.event ?? "unknown");
		const reference = String(data.reference ?? data.tx_ref ?? "");
		const providerEventId = String(
			params.payload.id ?? data.id ?? `${eventType}:${reference || Date.now()}`,
		);

		const db = this.getDb();

		// Idempotent inbox capture: duplicate providerEventId is safely ignored
		const [existingInbox] = await db
			.select()
			.from(webhookInbox)
			.where(eq(webhookInbox.providerEventId, providerEventId));
		if (existingInbox && existingInbox.provider === params.provider) {
			return { status: "duplicate_ignored", inboxId: existingInbox.id };
		}

		const [inboxRow] = await db
			.insert(webhookInbox)
			.values({
				provider: params.provider,
				providerEventId,
				eventType,
				signatureVerified: true,
				payloadJson: params.payload,
				processingStatus: "received",
			})
			.returning();

		if (!reference) {
			if (inboxRow) {
				await db
					.update(webhookInbox)
					.set({ processingStatus: "ignored", processedAt: new Date() })
					.where(eq(webhookInbox.id, inboxRow.id));
			}
			return { status: "ignored_no_reference", inboxId: inboxRow?.id };
		}

		const amountMinor =
			params.provider === "paystack"
				? Number(data.amount ?? 0)
				: Math.round(Number(data.amount ?? 0) * 100);
		const currency = String(data.currency ?? "NGN").toUpperCase();

		const isSuccess =
			eventType === "charge.success" ||
			eventType === "charge.completed" ||
			data.status === "success" ||
			data.status === "successful";

		const result = await this.applyGatewayOutcome({
			reference,
			provider: params.provider,
			outcome: isSuccess ? "succeeded" : "failed",
			verifiedAmountMinor: amountMinor,
			verifiedCurrency: currency,
			providerReference: String(data.reference ?? data.id ?? reference),
		});

		if (inboxRow) {
			await db
				.update(webhookInbox)
				.set({
					processingStatus: result.applied ? "processed" : "ignored",
					errorMessage: result.mismatchReason ?? null,
					processedAt: new Date(),
				})
				.where(eq(webhookInbox.id, inboxRow.id));
		}

		return { ...result, inboxId: inboxRow?.id };
	}

	/**
	 * Applies a verified gateway outcome with strict amount/currency check and
	 * durable effect_receipts idempotency so duplicate/late callbacks never double-fulfill.
	 */
	async applyGatewayOutcome(params: {
		reference: string;
		provider: PaymentProviderName;
		outcome: "succeeded" | "pending" | "failed";
		verifiedAmountMinor: number;
		verifiedCurrency: string;
		providerReference: string;
	}) {
		const db = this.getDb();
		const [intent] = await db
			.select()
			.from(paymentIntents)
			.where(eq(paymentIntents.reference, params.reference));

		if (!intent) {
			return { applied: false, reason: "intent_not_found" as const };
		}

		if (params.outcome === "succeeded") {
			if (
				params.verifiedAmountMinor !== intent.amountMinor ||
				params.verifiedCurrency.toUpperCase() !== intent.currency.toUpperCase()
			) {
				return {
					applied: false,
					reason: "amount_or_currency_mismatch" as const,
					mismatchReason: `Expected ${intent.amountMinor} ${intent.currency}, got ${params.verifiedAmountMinor} ${params.verifiedCurrency}`,
				};
			}
		}

		if (!canTransitionPaymentStatus(intent.status, params.outcome)) {
			return {
				applied: false,
				reason: "invalid_transition" as const,
				currentStatus: intent.status,
			};
		}

		// Idempotent fulfillment guard via effect_receipts
		const effectKey = `payment:${params.outcome}:${intent.id}`;
		const [existingEffect] = await db
			.select()
			.from(effectReceipts)
			.where(eq(effectReceipts.effectKey, effectKey));

		if (existingEffect) {
			return {
				applied: false,
				reason: "effect_already_applied" as const,
				intentId: intent.id,
			};
		}

		await db
			.update(paymentIntents)
			.set({
				status: params.outcome,
				providerReference: params.providerReference,
				verifiedAt:
					params.outcome === "succeeded" ? new Date() : intent.verifiedAt,
				updatedAt: new Date(),
			})
			.where(eq(paymentIntents.id, intent.id));

		await db.insert(effectReceipts).values({
			effectKey,
			aggregateType: "payment_intent",
			aggregateId: intent.id,
			resultSummaryJson: {
				reference: intent.reference,
				outcome: params.outcome,
				amountMinor: intent.amountMinor,
				currency: intent.currency,
			},
		});

		// Allocate & advance invoice/booking state on success
		if (params.outcome === "succeeded") {
			if (
				intent.purpose === "booking_deposit" ||
				intent.purpose === "booking_balance"
			) {
				const [invoice] = await db
					.select()
					.from(invoices)
					.where(eq(invoices.id, intent.targetId));

				if (invoice) {
					await db
						.insert(paymentAllocations)
						.values({
							paymentIntentId: intent.id,
							invoiceId: invoice.id,
							targetType: "invoice",
							targetId: invoice.id,
							allocatedMinor: intent.amountMinor,
							currency: intent.currency,
						})
						.onConflictDoNothing();

					const nextPaid = invoice.paidMinor + intent.amountMinor;
					const fullyPaid = nextPaid >= invoice.amountMinor;
					await db
						.update(invoices)
						.set({
							paidMinor: nextPaid,
							status: fullyPaid ? "paid" : "partially_paid",
							paidAt: fullyPaid ? new Date() : invoice.paidAt,
							updatedAt: new Date(),
						})
						.where(eq(invoices.id, invoice.id));

					if (fullyPaid && intent.purpose === "booking_deposit") {
						await db
							.update(bookings)
							.set({ status: "confirmed", updatedAt: new Date() })
							.where(eq(bookings.id, invoice.bookingId));
					}
				}
			}

			// Emit durable outbox event for receipt email + create internal notification
			await db.insert(outboxEvents).values({
				aggregateType: "payment_intent",
				aggregateId: intent.id,
				eventType: "payment.succeeded",
				payloadJson: {
					paymentIntentId: intent.id,
					reference: intent.reference,
					customerEmail: intent.customerEmail,
					customerName: intent.customerName,
					amountMinor: intent.amountMinor,
					currency: intent.currency,
					purpose: intent.purpose,
				},
			});

			await db.insert(notifications).values({
				recipientEmail: intent.customerEmail,
				channel: "in_app",
				category: "payment",
				title: `Payment received (${intent.reference})`,
				body: `Confirmed ${(intent.amountMinor / 100).toLocaleString()} ${intent.currency} from ${intent.customerName}.`,
				actionUrl: "/admin/payments",
			});
		}

		return { applied: true, intentId: intent.id, status: params.outcome };
	}

	/**
	 * Reconciles an unknown/pending intent directly against the payment provider.
	 */
	async reconcileIntent(intentId: string) {
		const db = this.getDb();
		const [intent] = await db
			.select()
			.from(paymentIntents)
			.where(eq(paymentIntents.id, intentId));
		if (!intent) {
			throw new NotFoundException(`Payment intent '${intentId}' not found`);
		}

		const adapter = this.getAdapter(intent.provider as PaymentProviderName);
		const verified = await adapter.verifyTransaction(
			intent.reference,
			intent.amountMinor,
			intent.currency,
		);

		return this.applyGatewayOutcome({
			reference: intent.reference,
			provider: intent.provider as PaymentProviderName,
			outcome: verified.status,
			verifiedAmountMinor: verified.amountMinor,
			verifiedCurrency: verified.currency,
			providerReference: verified.providerReference,
		});
	}

	/**
	 * Issues an admin-authorized refund with state check & audit trail.
	 */
	async issueRefund(params: {
		intentId: string;
		amountMinor?: number;
		reason: string;
		approvedByUserId?: string;
	}) {
		const db = this.getDb();
		const [intent] = await db
			.select()
			.from(paymentIntents)
			.where(eq(paymentIntents.id, params.intentId));
		if (!intent) {
			throw new NotFoundException(
				`Payment intent '${params.intentId}' not found`,
			);
		}
		if (
			intent.status !== "succeeded" &&
			intent.status !== "partially_refunded"
		) {
			throw new ConflictException(
				`Cannot refund payment in status '${intent.status}'`,
			);
		}

		const refundAmount = params.amountMinor ?? intent.amountMinor;
		if (refundAmount <= 0 || refundAmount > intent.amountMinor) {
			throw new BadRequestException("Refund amount exceeds original payment");
		}

		const adapter = this.getAdapter(intent.provider as PaymentProviderName);
		const gatewayRefund = await adapter.createRefund(
			intent.providerReference ?? intent.reference,
			refundAmount,
			params.reason,
		);

		const [created] = await db
			.insert(refunds)
			.values({
				paymentIntentId: intent.id,
				amountMinor: refundAmount,
				currency: intent.currency,
				reason: params.reason,
				status: gatewayRefund.status,
				providerRefundRef: gatewayRefund.providerRefundRef,
				approvedByUserId: params.approvedByUserId ?? null,
			})
			.returning();

		const nextIntentStatus =
			refundAmount >= intent.amountMinor ? "refunded" : "partially_refunded";
		await db
			.update(paymentIntents)
			.set({ status: nextIntentStatus, updatedAt: new Date() })
			.where(eq(paymentIntents.id, intent.id));

		return { refund: created, paymentStatus: nextIntentStatus };
	}
}
