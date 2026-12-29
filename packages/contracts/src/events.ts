import { z } from "zod";

export const eventModeSchema = z.enum(["in_person", "virtual", "hybrid"]);
export const eventStatusSchema = z.enum([
	"draft",
	"published",
	"closed",
	"cancelled",
]);

export const FORBIDDEN_CUSTOM_FIELD_PATTERNS = [
	/card/i,
	/cvv/i,
	/cvc/i,
	/pan\b/i,
	/bvn/i,
	/password/i,
	/pin\b/i,
	/<script/i,
	/onerror=/i,
];

export const eventFormFieldSchema = z.object({
	id: z.string().min(1).max(64),
	key: z
		.string()
		.min(2)
		.max(64)
		.regex(/^[a-z0-9_]+$/),
	label: z.string().min(2).max(120),
	type: z.enum([
		"short_text",
		"long_text",
		"email",
		"phone",
		"select",
		"checkbox",
		"number",
		"date",
	]),
	required: z.boolean().default(false),
	systemLocked: z.boolean().optional(),
	placeholder: z.string().max(160).optional(),
	options: z.array(z.string().min(1).max(120)).max(30).optional(),
});

export type EventFormField = z.infer<typeof eventFormFieldSchema>;

export const SYSTEM_CONTACT_FIELD_KEYS = [
	"full_name",
	"email",
	"phone",
] as const;

export function validateEventFormFields(fields: EventFormField[]): {
	valid: boolean;
	error?: string;
} {
	for (const reqKey of SYSTEM_CONTACT_FIELD_KEYS) {
		const found = fields.find((f) => f.key === reqKey);
		if (!found?.required) {
			return {
				valid: false,
				error: `Required system contact field '${reqKey}' cannot be removed or made optional.`,
			};
		}
	}

	for (const field of fields) {
		const combined = `${field.key} ${field.label} ${field.placeholder ?? ""}`;
		if (FORBIDDEN_CUSTOM_FIELD_PATTERNS.some((rx) => rx.test(combined))) {
			return {
				valid: false,
				error: `Field '${field.label}' is disallowed (sensitive payment/credential or unsafe HTML pattern).`,
			};
		}
	}

	return { valid: true };
}

export const upsertSpecialEventSchema = z.object({
	slug: z
		.string()
		.min(2)
		.max(140)
		.regex(/^[a-z0-9-]+$/),
	title: z.string().min(3).max(160),
	category: z.string().min(2).max(80).default("Masterclass"),
	summary: z.string().min(5).max(500),
	description: z.string().max(6000).optional().nullable(),
	coverImageUrl: z.string().max(600).optional().nullable(),
	mode: eventModeSchema.default("in_person"),
	venueLocation: z.string().max(240).optional().nullable(),
	privateVirtualUrl: z.string().url().optional().nullable(),
	eventDateLabel: z.string().min(2).max(100),
	capacity: z.number().int().min(1).max(10_000).default(50),
	isFree: z.boolean().default(true),
	priceMinor: z.number().int().nonnegative().default(0),
	currency: z.enum(["NGN", "USD", "GBP"]).default("NGN"),
	status: eventStatusSchema.default("draft"),
});

export const publishEventFormVersionSchema = z.object({
	fields: z.array(eventFormFieldSchema).min(3).max(40),
});

export const submitEventRegistrationSchema = z.object({
	formVersionNumber: z.number().int().min(1),
	guestName: z.string().min(2).max(120),
	guestEmail: z.string().email().max(160),
	guestPhone: z.string().min(7).max(32),
	answers: z.record(z.string(), z.unknown()).default({}),
	provider: z.enum(["paystack", "flutterwave"]).optional(),
});
