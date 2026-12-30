import { z } from "zod";

/**
 * Approved MVP campaign segments (FR-15 / P08-T02).
 * Shop/cart/order segmentation is explicitly excluded from MVP.
 */
export const ALLOWED_CAMPAIGN_SEGMENTS = [
	"events",
	"learners",
	"cohorts",
	"enquiries",
	"booking_clients",
	"individual",
] as const;

export type CampaignSegment = (typeof ALLOWED_CAMPAIGN_SEGMENTS)[number];

export const updateNotificationPreferencesSchema = z.object({
	inAppEnabled: z.boolean().optional(),
	transactionalEmailEnabled: z.boolean().optional(),
	cohortAnnouncementsEmail: z.boolean().optional(),
	eventRemindersEmail: z.boolean().optional(),
	marketingConsent: z.boolean().optional(),
});

export type UpdateNotificationPreferencesInput = z.infer<
	typeof updateNotificationPreferencesSchema
>;

export const createCampaignSchema = z.object({
	name: z.string().trim().min(2).max(160),
	segmentType: z.enum(ALLOWED_CAMPAIGN_SEGMENTS),
	segmentFilterId: z.string().trim().max(120).optional(),
	templateKey: z
		.enum([
			"cohort_announcement",
			"event_reminder",
			"booking_update",
			"general_notice",
		])
		.default("cohort_announcement"),
	subject: z.string().trim().min(3).max(200),
	previewText: z.string().trim().max(240).optional(),
	bodyMarkdown: z.string().trim().min(5).max(10_000),
	scheduledFor: z.string().datetime().optional(),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

export function isDisallowedShopSegment(segment: string): boolean {
	return /shop|cart|order|product|ecommerce/i.test(segment);
}
