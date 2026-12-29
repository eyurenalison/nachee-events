import { parseServerEnv } from "@nachee/config";
import {
	createPaymentIntentSchema,
	createRefundSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	desc,
	emailDeliveries,
	emailSuppressions,
	eq,
	paymentAttempts,
	paymentIntents,
	refunds,
	webhookInbox,
} from "@nachee/database";
import {
	Body,
	Controller,
	Get,
	Headers,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import { PaymentStateMachineService } from "./payment-state-machine.service.js";

@ApiTags("Payments & Webhooks")
@Controller()
export class PaymentsController {
	constructor(private readonly payments: PaymentStateMachineService) {}

	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	/**
	 * Generic hosted checkout initializer reusable across Bookings, Phase 6 Events, and Phase 7 Courses (P05-T04).
	 */
	@Post("payments/intents")
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "createPaymentIntent",
		summary:
			"Initialize a generic idempotent hosted payment intent (Paystack or Flutterwave)",
	})
	async createIntent(
		@Body(new ZodValidationPipe(createPaymentIntentSchema))
		body: {
			idempotencyKey: string;
			purpose:
				| "booking_deposit"
				| "booking_balance"
				| "event_registration"
				| "course_enrollment";
			targetId: string;
			customerEmail: string;
			customerName: string;
			amountMinor: number;
			currency: "NGN" | "USD" | "GBP";
			provider: "paystack" | "flutterwave";
			callbackUrl?: string;
			metadata?: Record<string, unknown>;
		},
	) {
		return this.payments.initializeIntent(body);
	}

	@Get("payments/intents/:reference/status")
	@ApiOperation({
		operationId: "getPaymentIntentStatus",
		summary: "Read current verified status of a payment intent by reference",
	})
	async getStatus(@Param("reference") reference: string) {
		const db = this.getDb();
		const [intent] = await db
			.select()
			.from(paymentIntents)
			.where(eq(paymentIntents.reference, reference));
		if (!intent) {
			throw new NotFoundException(`Payment reference '${reference}' not found`);
		}
		return {
			reference: intent.reference,
			status: intent.status,
			amountMinor: intent.amountMinor,
			currency: intent.currency,
			provider: intent.provider,
			purpose: intent.purpose,
			verifiedAt: intent.verifiedAt,
		};
	}

	@Post("webhooks/paystack")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "handlePaystackWebhook",
		summary: "Capture and idempotently process a signed Paystack webhook event",
	})
	async paystackWebhook(
		@Req() req: AuthenticatedRequest & { rawBody?: Buffer },
		@Headers("x-paystack-signature") signature: string | undefined,
		@Body() payload: Record<string, unknown>,
	) {
		const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(payload);
		return this.payments.handleProviderWebhook({
			provider: "paystack",
			rawBody,
			signatureHeader: signature,
			payload,
		});
	}

	@Post("webhooks/flutterwave")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "handleFlutterwaveWebhook",
		summary:
			"Capture and idempotently process a signed Flutterwave webhook event",
	})
	async flutterwaveWebhook(
		@Req() req: AuthenticatedRequest & { rawBody?: Buffer },
		@Headers("verif-hash") verifHash: string | undefined,
		@Body() payload: Record<string, unknown>,
	) {
		const rawBody = req.rawBody?.toString("utf8") ?? JSON.stringify(payload);
		return this.payments.handleProviderWebhook({
			provider: "flutterwave",
			rawBody,
			signatureHeader: verifHash,
			payload,
		});
	}

	@Post("webhooks/resend")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "handleResendWebhook",
		summary:
			"Process Resend email delivery, bounce, and complaint callbacks into suppression list",
	})
	async resendWebhook(@Body() payload: Record<string, unknown>) {
		const db = this.getDb();
		const eventType = String(payload.type ?? "unknown");
		const data = (payload.data ?? {}) as Record<string, unknown>;
		const messageId = String(data.email_id ?? data.id ?? "");
		const toList = Array.isArray(data.to) ? data.to : [];
		const recipient = String(toList[0] ?? data.email ?? "").toLowerCase();

		if (messageId) {
			const mappedStatus =
				eventType === "email.delivered"
					? "delivered"
					: eventType === "email.bounced"
						? "bounced"
						: eventType === "email.complained"
							? "complained"
							: "sent";

			await db
				.update(emailDeliveries)
				.set({ status: mappedStatus, updatedAt: new Date() })
				.where(eq(emailDeliveries.providerMessageId, messageId));
		}

		if (
			recipient &&
			(eventType === "email.bounced" || eventType === "email.complained")
		) {
			await db
				.insert(emailSuppressions)
				.values({
					email: recipient,
					reason: eventType === "email.bounced" ? "bounce" : "complaint",
					sourceEventId: messageId || null,
				})
				.onConflictDoNothing();
		}

		return { received: true, eventType };
	}

	// ---------------- Admin Finance & Reconciliation (UI-ADM-11) ----------------

	@Get("admin/payments")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("finance.read")
	@ApiOperation({
		operationId: "adminListPayments",
		summary: "List payment intents for the Admin Finance dashboard",
	})
	async adminListPayments() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(paymentIntents)
			.orderBy(desc(paymentIntents.createdAt))
			.limit(100);
		return { payments: items };
	}

	@Get("admin/payments/:id")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("finance.read")
	@ApiOperation({
		operationId: "adminGetPaymentDetail",
		summary:
			"Inspect payment intent detail along with its gateway attempts and refunds",
	})
	async adminGetPayment(@Param("id") id: string) {
		const db = this.getDb();
		const [intent] = await db
			.select()
			.from(paymentIntents)
			.where(eq(paymentIntents.id, id));
		if (!intent) throw new NotFoundException(`Payment '${id}' not found`);

		const attempts = await db
			.select()
			.from(paymentAttempts)
			.where(eq(paymentAttempts.paymentIntentId, id))
			.orderBy(desc(paymentAttempts.createdAt));

		const intentRefunds = await db
			.select()
			.from(refunds)
			.where(eq(refunds.paymentIntentId, id))
			.orderBy(desc(refunds.createdAt));

		return { payment: intent, attempts, refunds: intentRefunds };
	}

	@Post("admin/payments/:id/reconcile")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("finance.reconcile")
	@ApiOperation({
		operationId: "adminReconcilePayment",
		summary:
			"Verify an unknown or pending payment directly with the gateway and apply idempotent effects",
	})
	async adminReconcile(
		@Param("id") id: string,
		@Req() req: AuthenticatedRequest,
	) {
		const result = await this.payments.reconcileIntent(id);
		const db = this.getDb();
		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles?.[0] ?? "admin",
			action: "finance.payment.reconciled",
			targetType: "payment_intent",
			targetId: id,
			requestId: req.requestId ?? "unknown",
			result: "success",
			redactedChanges: result as Record<string, unknown>,
		});
		return result;
	}

	@Post("admin/payments/:id/refund")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("finance.refund")
	@ApiOperation({
		operationId: "adminRefundPayment",
		summary: "Issue an audited full or partial refund for a succeeded payment",
	})
	async adminRefund(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(createRefundSchema))
		body: { amountMinor?: number; reason: string },
		@Req() req: AuthenticatedRequest,
	) {
		const result = await this.payments.issueRefund({
			intentId: id,
			amountMinor: body.amountMinor,
			reason: body.reason,
			approvedByUserId: req.principal?.userId,
		});
		const db = this.getDb();
		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles?.[0] ?? "admin",
			action: "finance.payment.refunded",
			targetType: "payment_intent",
			targetId: id,
			requestId: req.requestId ?? "unknown",
			result: "success",
			redactedChanges: {
				refundId: result.refund?.id,
				amountMinor: result.refund?.amountMinor,
				reason: body.reason,
			},
		});
		return result;
	}

	@Get("admin/refunds")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("finance.read")
	@ApiOperation({
		operationId: "adminListRefunds",
		summary: "List all issued refunds",
	})
	async adminListRefunds() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(refunds)
			.orderBy(desc(refunds.createdAt))
			.limit(100);
		return { refunds: items };
	}

	@Get("admin/reconciliation")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("finance.read")
	@ApiOperation({
		operationId: "adminListReconciliationInbox",
		summary: "List webhook inbox records for payment reconciliation and replay",
	})
	async adminReconciliation() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(webhookInbox)
			.orderBy(desc(webhookInbox.receivedAt))
			.limit(100);
		return { webhooks: items };
	}
}
