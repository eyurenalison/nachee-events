import { z } from "zod";

/**
 * Typed CMS Section Blocks (UI-ADM-02, FR-13).
 * No arbitrary executable HTML/JS permitted.
 */
export const cmsBlockTypeSchema = z.enum([
	"hero",
	"rich_text",
	"image_video",
	"gallery",
	"cta",
	"faq",
	"cards",
	"featured_list",
]);

export const cmsSectionBlockSchema = z.object({
	id: z.string().min(1).max(64),
	type: cmsBlockTypeSchema,
	visible: z.boolean().default(true),
	order: z.number().int().min(0),
	eyebrow: z.string().max(120).optional(),
	heading: z.string().max(240).optional(),
	body: z.string().max(5000).optional(),
	ctaLabel: z.string().max(80).optional(),
	ctaHref: z.string().max(300).optional(),
	mediaUrl: z.string().max(600).optional(),
	mediaAlt: z.string().max(240).optional(),
	items: z
		.array(
			z.object({
				title: z.string().max(160),
				subtitle: z.string().max(400).optional(),
				href: z.string().max(300).optional(),
				imageUrl: z.string().max(600).optional(),
				tag: z.string().max(80).optional(),
			}),
		)
		.optional(),
});

export type CmsSectionBlock = z.infer<typeof cmsSectionBlockSchema>;

export const upsertCmsPageSchema = z.object({
	title: z.string().min(1).max(160),
	seoTitle: z.string().max(160).optional().nullable(),
	seoDescription: z.string().max(320).optional().nullable(),
	sections: z.array(cmsSectionBlockSchema),
	changeNote: z.string().max(240).optional(),
});

export type UpsertCmsPageInput = z.infer<typeof upsertCmsPageSchema>;

export const rollbackCmsPageSchema = z.object({
	revisionNumber: z.number().int().min(1),
	changeNote: z.string().max(240).optional(),
});

export const updateSiteSettingsSchema = z.object({
	businessName: z.string().min(1).max(120).optional(),
	tagline: z.string().min(1).max(240).optional(),
	contactPhone: z.string().min(7).max(32).optional(),
	whatsappVerified: z.boolean().optional(),
	whatsappDefaultMessage: z.string().min(1).max(400).optional(),
	instagramUrl: z.string().url().optional(),
	canonicalOrigin: z.string().url().optional().nullable(),
	navigationJson: z.record(z.string(), z.unknown()).optional(),
	brandTokensJson: z.record(z.string(), z.unknown()).optional(),
	seoDefaultsJson: z.record(z.string(), z.unknown()).optional(),
});

export const upsertServiceCategorySchema = z.object({
	slug: z
		.string()
		.min(2)
		.max(120)
		.regex(/^[a-z0-9-]+$/),
	name: z.string().min(2).max(120),
	groupName: z.string().min(2).max(80),
	summary: z.string().min(5).max(400),
	description: z.string().max(4000).optional().nullable(),
	coverImageUrl: z.string().max(600).optional().nullable(),
	galleryMediaJson: z
		.array(
			z.object({
				id: z.string().min(1).max(64),
				url: z.string().min(1).max(600),
				alt: z.string().min(1).max(240),
				caption: z.string().max(300).optional(),
				mediaType: z.enum(["photo", "video"]).default("photo"),
			}),
		)
		.optional(),
	seoTitle: z.string().max(160).optional().nullable(),
	seoDescription: z.string().max(320).optional().nullable(),
	displayOrder: z.number().int().min(1),
	isPublished: z.boolean().default(true),
});

export const upsertWorkSchema = z.object({
	slug: z
		.string()
		.min(2)
		.max(140)
		.regex(/^[a-z0-9-]+$/),
	title: z.string().min(2).max(160),
	summary: z.string().min(5).max(500),
	editorialBody: z.string().max(6000).optional().nullable(),
	eventDateLabel: z.string().max(80).optional().nullable(),
	locationLabel: z.string().max(120).optional().nullable(),
	coverImageUrl: z.string().min(1).max(600),
	coverImageAlt: z.string().min(2).max(240),
	categoryIds: z.array(z.string().uuid()).min(1),
	mediaItems: z
		.array(
			z.object({
				id: z.string().min(1).max(64),
				url: z.string().min(1).max(600),
				alt: z.string().min(1).max(240),
				caption: z.string().max(300).optional(),
				mediaType: z.enum(["photo", "video"]).default("photo"),
			}),
		)
		.default([]),
	isFeatured: z.boolean().default(false),
	isPublished: z.boolean().default(true),
	displayOrder: z.number().int().min(1).default(1),
});

export const upsertFaqSchema = z.object({
	category: z.string().min(2).max(80),
	question: z.string().min(5).max(300),
	answer: z.string().min(5).max(3000),
	displayOrder: z.number().int().min(1).default(1),
	isPublished: z.boolean().default(true),
});

export const upsertLegalDocSchema = z.object({
	title: z.string().min(2).max(160),
	version: z.string().min(1).max(32),
	bodyMarkdown: z.string().max(30000),
	isPublished: z.boolean().default(false),
});

/**
 * Guest Consultation Enquiry (FR-17, API-04 — no account required).
 */
export const createEnquirySchema = z.object({
	fullName: z.string().min(2).max(120),
	email: z.string().email().max(160),
	phone: z.string().min(7).max(32),
	categorySlug: z.string().min(1).max(120),
	contextType: z
		.enum(["general", "service", "work", "event"])
		.default("general"),
	contextSlug: z.string().max(140).optional().nullable(),
	eventDateText: z.string().max(80).optional().nullable(),
	guestCountText: z.string().max(80).optional().nullable(),
	notes: z.string().min(10).max(3000),
	turnstileToken: z.string().optional(),
});

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;

export const updateEnquiryAdminSchema = z.object({
	status: z
		.enum(["new", "contacted", "quoted", "converted", "archived"])
		.optional(),
	staffNotes: z.string().max(3000).optional().nullable(),
});

/**
 * Direct-to-R2 Image/Public Media Upload Init & Complete (FR-08, ARC-18).
 */
export const ALLOWED_PUBLIC_MEDIA_MIMES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"image/avif",
	"video/mp4",
] as const;

export const initMediaUploadSchema = z.object({
	fileName: z.string().min(1).max(200),
	mimeType: z.enum(ALLOWED_PUBLIC_MEDIA_MIMES),
	sizeBytes: z
		.number()
		.int()
		.positive()
		.max(50 * 1024 * 1024, "Public media upload exceeds 50 MB limit"),
	altText: z.string().max(240).default(""),
	bucket: z.enum(["public", "private"]).default("public"),
});

export type InitMediaUploadInput = z.infer<typeof initMediaUploadSchema>;

export const ALLOWED_MULTIPART_MEDIA_MIMES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"image/avif",
	"video/mp4",
	"video/webm",
	"video/quicktime",
	"video/x-matroska",
] as const;

export const initMultipartUploadSchema = z.object({
	fileName: z.string().min(1).max(200),
	mimeType: z.enum(ALLOWED_MULTIPART_MEDIA_MIMES),
	sizeBytes: z
		.number()
		.int()
		.positive()
		.max(2 * 1024 * 1024 * 1024, "Single video upload exceeds 2 GiB limit"),
	altText: z.string().max(240).default(""),
	bucket: z
		.enum(["public", "private", "private_source", "private_stream"])
		.default("private_source"),
});

export type InitMultipartUploadInput = z.infer<
	typeof initMultipartUploadSchema
>;

export const completeMediaUploadSchema = z.object({
	width: z.number().int().positive().optional(),
	height: z.number().int().positive().optional(),
	altText: z.string().max(240).optional(),
});
