import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { enquiries } from "./cms.js";

/**
 * Bookings lifecycle (AGENTS.md §6, FR-17, UI-ADM-10):
 * requested -> under_review -> quoted -> accepted -> awaiting_deposit -> confirmed -> in_progress -> completed
 * plus rejected | expired | cancelled. Fulfillment state is separate from financial state.
 */
export const bookings = pgTable(
	"bookings",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		bookingCode: text("booking_code").notNull(),
		enquiryId: uuid("enquiry_id").references(() => enquiries.id, {
			onDelete: "set null",
		}),
		customerName: text("customer_name").notNull(),
		customerEmail: text("customer_email").notNull(),
		customerPhone: text("customer_phone").notNull(),
		categorySlug: text("category_slug").notNull(),
		eventTitle: text("event_title").notNull(),
		eventDate: timestamp("event_date", { withTimezone: true }),
		eventDateLabel: text("event_date_label"),
		venueLocation: text("venue_location"),
		guestCount: integer("guest_count"),
		status: text("status").notNull().default("requested"),
		/** SHA-256 hash of scoped guest access token for account-free quote/booking view */
		scopedTokenHash: text("scoped_token_hash").notNull(),
		staffNotes: text("staff_notes"),
		createdByUserId: text("created_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("bookings_code_uidx").on(table.bookingCode),
		uniqueIndex("bookings_scoped_token_uidx").on(table.scopedTokenHash),
		index("bookings_status_date_idx").on(table.status, table.eventDate),
	],
);

/**
 * Immutable Quotation snapshots linked to a Booking (integer minor currency units).
 */
export const quotations = pgTable(
	"quotations",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		quoteNumber: text("quote_number").notNull(),
		bookingId: uuid("booking_id")
			.notNull()
			.references(() => bookings.id, { onDelete: "cascade" }),
		currency: text("currency").notNull().default("NGN"),
		itemsJson: jsonb("items_json")
			.$type<
				Array<{
					label: string;
					quantity: number;
					unitMinor: number;
					totalMinor: number;
				}>
			>()
			.notNull()
			.default([]),
		subtotalMinor: integer("subtotal_minor").notNull(),
		depositRequiredMinor: integer("deposit_required_minor")
			.notNull()
			.default(0),
		totalMinor: integer("total_minor").notNull(),
		termsNote: text("terms_note"),
		status: text("status").notNull().default("draft"), // draft | sent | accepted | expired | superseded
		validUntil: timestamp("valid_until", { withTimezone: true }),
		acceptedAt: timestamp("accepted_at", { withTimezone: true }),
		createdByUserId: text("created_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("quotations_number_uidx").on(table.quoteNumber),
		index("quotations_booking_idx").on(table.bookingId),
	],
);

/**
 * Deposit / Balance / Full Invoices for Bookings (integer minor currency units).
 */
export const invoices = pgTable(
	"invoices",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		invoiceNumber: text("invoice_number").notNull(),
		bookingId: uuid("booking_id")
			.notNull()
			.references(() => bookings.id, { onDelete: "cascade" }),
		quotationId: uuid("quotation_id").references(() => quotations.id, {
			onDelete: "set null",
		}),
		invoiceType: text("invoice_type").notNull().default("deposit"), // deposit | balance | full
		currency: text("currency").notNull().default("NGN"),
		amountMinor: integer("amount_minor").notNull(),
		paidMinor: integer("paid_minor").notNull().default(0),
		status: text("status").notNull().default("issued"), // issued | partially_paid | paid | void | refunded
		dueAt: timestamp("due_at", { withTimezone: true }),
		paidAt: timestamp("paid_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("invoices_number_uidx").on(table.invoiceNumber),
		index("invoices_booking_status_idx").on(table.bookingId, table.status),
	],
);

/**
 * Authoritative Payment Intents (FR-18, GATE-08, P05-T02).
 * Generic across bookings, Phase 6 events, and Phase 7 course enrollments.
 * Stores integer minor currency units; never stores card PAN/CVV.
 */
export const paymentIntents = pgTable(
	"payment_intents",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		idempotencyKey: text("idempotency_key").notNull(),
		reference: text("reference").notNull(),
		purpose: text("purpose").notNull(), // booking_deposit | booking_balance | event_registration | course_enrollment
		targetId: text("target_id").notNull(),
		customerEmail: text("customer_email").notNull(),
		customerName: text("customer_name").notNull(),
		amountMinor: integer("amount_minor").notNull(),
		currency: text("currency").notNull().default("NGN"),
		provider: text("provider").notNull(), // paystack | flutterwave
		status: text("status").notNull().default("created"), // created | pending | succeeded | failed | cancelled | partially_refunded | refunded | disputed
		providerCheckoutUrl: text("provider_checkout_url"),
		providerReference: text("provider_reference"),
		metadataJson: jsonb("metadata_json")
			.$type<Record<string, unknown>>()
			.notNull()
			.default({}),
		verifiedAt: timestamp("verified_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("payment_intents_idempotency_uidx").on(table.idempotencyKey),
		uniqueIndex("payment_intents_reference_uidx").on(table.reference),
		index("payment_intents_status_created_idx").on(
			table.status,
			table.createdAt,
		),
	],
);

/**
 * Individual Gateway Payment Attempts linked to a Payment Intent.
 */
export const paymentAttempts = pgTable(
	"payment_attempts",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		paymentIntentId: uuid("payment_intent_id")
			.notNull()
			.references(() => paymentIntents.id, { onDelete: "cascade" }),
		provider: text("provider").notNull(),
		attemptReference: text("attempt_reference").notNull(),
		status: text("status").notNull().default("initialized"), // initialized | pending | succeeded | failed | abandoned
		failureReason: text("failure_reason"),
		gatewaySummaryJson: jsonb("gateway_summary_json")
			.$type<Record<string, unknown>>()
			.notNull()
			.default({}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("payment_attempts_ref_uidx").on(table.attemptReference),
		index("payment_attempts_intent_idx").on(table.paymentIntentId),
	],
);

/**
 * Allocations tying a succeeded Payment Intent to a specific Invoice / Target.
 */
export const paymentAllocations = pgTable(
	"payment_allocations",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		paymentIntentId: uuid("payment_intent_id")
			.notNull()
			.references(() => paymentIntents.id, { onDelete: "cascade" }),
		invoiceId: uuid("invoice_id").references(() => invoices.id, {
			onDelete: "set null",
		}),
		targetType: text("target_type").notNull(), // invoice | event_registration | enrollment
		targetId: text("target_id").notNull(),
		allocatedMinor: integer("allocated_minor").notNull(),
		currency: text("currency").notNull().default("NGN"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("payment_allocations_intent_target_uidx").on(
			table.paymentIntentId,
			table.targetType,
			table.targetId,
		),
	],
);

/**
 * Admin-authorized Refunds linked to a Payment Intent (UI-ADM-11).
 */
export const refunds = pgTable(
	"refunds",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		paymentIntentId: uuid("payment_intent_id")
			.notNull()
			.references(() => paymentIntents.id, { onDelete: "cascade" }),
		amountMinor: integer("amount_minor").notNull(),
		currency: text("currency").notNull().default("NGN"),
		reason: text("reason").notNull(),
		status: text("status").notNull().default("requested"), // requested | processing | succeeded | failed
		providerRefundRef: text("provider_refund_ref"),
		approvedByUserId: text("approved_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [index("refunds_intent_idx").on(table.paymentIntentId)],
);

/**
 * Gateway Disputes / Chargebacks.
 */
export const paymentDisputes = pgTable(
	"payment_disputes",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		paymentIntentId: uuid("payment_intent_id")
			.notNull()
			.references(() => paymentIntents.id, { onDelete: "cascade" }),
		provider: text("provider").notNull(),
		providerDisputeId: text("provider_dispute_id").notNull(),
		amountMinor: integer("amount_minor").notNull(),
		currency: text("currency").notNull().default("NGN"),
		reason: text("reason"),
		status: text("status").notNull().default("open"), // open | evidence_submitted | won | lost
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("payment_disputes_provider_uidx").on(
			table.provider,
			table.providerDisputeId,
		),
	],
);

/**
 * Durable Webhook Inbox for idempotent raw signed webhook capture (GATE-08, GATE-09).
 */
export const webhookInbox = pgTable(
	"webhook_inbox",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		provider: text("provider").notNull(), // paystack | flutterwave | resend
		providerEventId: text("provider_event_id").notNull(),
		eventType: text("event_type").notNull(),
		signatureVerified: boolean("signature_verified").notNull().default(false),
		payloadJson: jsonb("payload_json")
			.$type<Record<string, unknown>>()
			.notNull(),
		processingStatus: text("processing_status").notNull().default("received"), // received | processed | ignored | failed
		errorMessage: text("error_message"),
		receivedAt: timestamp("received_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		processedAt: timestamp("processed_at", { withTimezone: true }),
	},
	(table) => [
		uniqueIndex("webhook_inbox_provider_event_uidx").on(
			table.provider,
			table.providerEventId,
		),
		index("webhook_inbox_status_idx").on(table.processingStatus),
	],
);

/**
 * Durable Effect Receipts proving idempotent side-effect execution across retries/crashes (GATE-09).
 */
export const effectReceipts = pgTable(
	"effect_receipts",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		effectKey: text("effect_key").notNull(),
		aggregateType: text("aggregate_type").notNull(),
		aggregateId: text("aggregate_id").notNull(),
		resultSummaryJson: jsonb("result_summary_json")
			.$type<Record<string, unknown>>()
			.notNull()
			.default({}),
		appliedAt: timestamp("applied_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("effect_receipts_key_uidx").on(table.effectKey)],
);

/**
 * Internal Notification Inbox (P05-T05, shared with Phase 8).
 */
export const notifications = pgTable(
	"notifications",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		recipientUserId: text("recipient_user_id").references(() => users.id, {
			onDelete: "cascade",
		}),
		recipientEmail: text("recipient_email"),
		channel: text("channel").notNull().default("in_app"), // in_app | email
		category: text("category").notNull().default("general"), // booking | payment | event | course | system
		title: text("title").notNull(),
		body: text("body").notNull(),
		actionUrl: text("action_url"),
		readAt: timestamp("read_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("notifications_user_read_idx").on(
			table.recipientUserId,
			table.readAt,
		),
	],
);

/**
 * Resend Email Delivery Tracking & Suppression List (P05-T05).
 */
export const emailDeliveries = pgTable(
	"email_deliveries",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		provider: text("provider").notNull().default("resend"),
		providerMessageId: text("provider_message_id"),
		recipientEmail: text("recipient_email").notNull(),
		templateKey: text("template_key").notNull(),
		subject: text("subject").notNull(),
		status: text("status").notNull().default("queued"), // queued | sent | delivered | bounced | complained | suppressed | failed
		errorMessage: text("error_message"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("email_deliveries_provider_msg_uidx").on(
			table.providerMessageId,
		),
		index("email_deliveries_recipient_idx").on(table.recipientEmail),
	],
);

export const emailSuppressions = pgTable(
	"email_suppressions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		email: text("email").notNull(),
		reason: text("reason").notNull(), // bounce | complaint | manual
		sourceEventId: text("source_event_id"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("email_suppressions_email_uidx").on(table.email)],
);
