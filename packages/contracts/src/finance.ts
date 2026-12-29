import { z } from "zod";

export const paymentProviderSchema = z.enum(["paystack", "flutterwave"]);
export const paymentPurposeSchema = z.enum([
	"booking_deposit",
	"booking_balance",
	"event_registration",
	"course_enrollment",
]);

export const paymentStatusSchema = z.enum([
	"created",
	"pending",
	"succeeded",
	"failed",
	"cancelled",
	"partially_refunded",
	"refunded",
	"disputed",
]);

export const createPaymentIntentSchema = z.object({
	idempotencyKey: z.string().min(8).max(120),
	purpose: paymentPurposeSchema,
	targetId: z.string().min(1).max(120),
	customerEmail: z.string().email().max(160),
	customerName: z.string().min(2).max(120),
	amountMinor: z.number().int().positive(),
	currency: z.enum(["NGN", "USD", "GBP"]).default("NGN"),
	provider: paymentProviderSchema.default("paystack"),
	callbackUrl: z.string().url().optional(),
	metadata: z.record(z.string(), z.unknown()).optional(),
});

export const createRefundSchema = z.object({
	amountMinor: z.number().int().positive().optional(),
	reason: z.string().min(5).max(500),
});

export const bookingStatusSchema = z.enum([
	"requested",
	"under_review",
	"quoted",
	"accepted",
	"awaiting_deposit",
	"confirmed",
	"in_progress",
	"completed",
	"rejected",
	"expired",
	"cancelled",
]);

export const createBookingSchema = z.object({
	enquiryId: z.string().uuid().optional().nullable(),
	customerName: z.string().min(2).max(120),
	customerEmail: z.string().email().max(160),
	customerPhone: z.string().min(7).max(32),
	categorySlug: z.string().min(1).max(120),
	eventTitle: z.string().min(3).max(160),
	eventDateLabel: z.string().max(80).optional(),
	venueLocation: z.string().max(180).optional(),
	guestCount: z.number().int().positive().optional(),
	staffNotes: z.string().max(2000).optional(),
});

export const updateBookingStatusSchema = z.object({
	status: bookingStatusSchema,
	staffNotes: z.string().max(2000).optional(),
});

export const createQuotationSchema = z.object({
	bookingId: z.string().uuid(),
	currency: z.enum(["NGN", "USD", "GBP"]).default("NGN"),
	items: z
		.array(
			z.object({
				label: z.string().min(2).max(160),
				quantity: z.number().int().positive(),
				unitMinor: z.number().int().nonnegative(),
			}),
		)
		.min(1),
	depositRequiredMinor: z.number().int().nonnegative().default(0),
	termsNote: z.string().max(2000).optional(),
	validDays: z.number().int().min(1).max(90).default(14),
});

export const createInvoiceSchema = z.object({
	bookingId: z.string().uuid(),
	quotationId: z.string().uuid().optional().nullable(),
	invoiceType: z.enum(["deposit", "balance", "full"]).default("deposit"),
	currency: z.enum(["NGN", "USD", "GBP"]).default("NGN"),
	amountMinor: z.number().int().positive(),
	dueDays: z.number().int().min(1).max(90).default(7),
});
