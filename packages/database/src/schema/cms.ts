import {
	bigint,
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.js";

/**
 * Global site settings, navigation, brand tokens, contact & WhatsApp configuration (§3.5, UI-ADM-03).
 */
export const siteSettings = pgTable("site_settings", {
	key: text("key").primaryKey(), // e.g. 'default'
	businessName: text("business_name").notNull().default("Nachee Events"),
	tagline: text("tagline")
		.notNull()
		.default("Events Management, Bespoke Baking & Cohort Courses"),
	contactPhone: text("contact_phone").notNull().default("+234185238828"),
	whatsappVerified: boolean("whatsapp_verified").notNull().default(false),
	whatsappDefaultMessage: text("whatsapp_default_message")
		.notNull()
		.default("Hello Nachee Events, I would like to discuss an upcoming event."),
	instagramUrl: text("instagram_url")
		.notNull()
		.default("https://www.instagram.com/nachee_events/"),
	canonicalOrigin: text("canonical_origin"),
	navigationJson: jsonb("navigation_json")
		.$type<Record<string, unknown>>()
		.notNull()
		.default({}),
	brandTokensJson: jsonb("brand_tokens_json")
		.$type<Record<string, unknown>>()
		.notNull()
		.default({}),
	seoDefaultsJson: jsonb("seo_defaults_json")
		.$type<Record<string, unknown>>()
		.notNull()
		.default({}),
	updatedByUserId: text("updated_by_user_id").references(() => users.id, {
		onDelete: "set null",
	}),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

/**
 * CMS Pages with ordered typed section blocks, draft/published state, and revision pointers (§3.5, FR-13).
 */
export const cmsPages = pgTable(
	"cms_pages",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		slug: text("slug").notNull(),
		title: text("title").notNull(),
		seoTitle: text("seo_title"),
		seoDescription: text("seo_description"),
		status: text("status").notNull().default("draft"), // draft | published | archived
		draftSectionsJson: jsonb("draft_sections_json")
			.$type<Array<Record<string, unknown>>>()
			.notNull()
			.default([]),
		publishedSectionsJson: jsonb("published_sections_json")
			.$type<Array<Record<string, unknown>>>()
			.notNull()
			.default([]),
		currentRevision: integer("current_revision").notNull().default(1),
		publishedRevision: integer("published_revision"),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		updatedByUserId: text("updated_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("cms_pages_slug_uidx").on(table.slug)],
);

/**
 * Immutable CMS Page Revisions for history and safe rollback (§3.5, UI-ADM-02).
 */
export const cmsPageRevisions = pgTable(
	"cms_page_revisions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		pageId: uuid("page_id")
			.notNull()
			.references(() => cmsPages.id, { onDelete: "cascade" }),
		revisionNumber: integer("revision_number").notNull(),
		title: text("title").notNull(),
		seoTitle: text("seo_title"),
		seoDescription: text("seo_description"),
		sectionsJson: jsonb("sections_json")
			.$type<Array<Record<string, unknown>>>()
			.notNull()
			.default([]),
		changeNote: text("change_note"),
		createdByUserId: text("created_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("cms_page_revisions_page_rev_uidx").on(
			table.pageId,
			table.revisionNumber,
		),
	],
);

/**
 * All 15 owner-supplied Event Service Categories (CMS-managed, never hardcoded nav; FR-02, ARC-20).
 */
export const serviceCategories = pgTable(
	"service_categories",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		slug: text("slug").notNull(),
		name: text("name").notNull(),
		groupName: text("group_name").notNull(),
		summary: text("summary").notNull(),
		description: text("description"),
		coverImageUrl: text("cover_image_url"),
		galleryMediaJson: jsonb("gallery_media_json")
			.$type<
				Array<{
					id: string;
					url: string;
					alt: string;
					caption?: string;
					mediaType: "photo" | "video";
				}>
			>()
			.notNull()
			.default([]),
		seoTitle: text("seo_title"),
		seoDescription: text("seo_description"),
		displayOrder: integer("display_order").notNull(),
		isPublished: boolean("is_published").notNull().default(true),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("service_categories_slug_uidx").on(table.slug),
		index("service_categories_order_idx").on(table.displayOrder),
	],
);

/**
 * Individual Services / Sub-services linked to Service Categories (FR-02).
 * Optional pricing stored in integer minor currency units (e.g., kobo).
 */
export const services = pgTable(
	"services",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		categoryId: uuid("category_id")
			.notNull()
			.references(() => serviceCategories.id, { onDelete: "cascade" }),
		slug: text("slug").notNull(),
		name: text("name").notNull(),
		summary: text("summary").notNull(),
		description: text("description"),
		startingPriceMinor: integer("starting_price_minor"),
		currency: text("currency").notNull().default("NGN"),
		isAvailable: boolean("is_available").notNull().default(true),
		isPublished: boolean("is_published").notNull().default(true),
		displayOrder: integer("display_order").notNull().default(1),
		galleryJson: jsonb("gallery_json")
			.$type<
				Array<{ url: string; alt: string; mediaType: "photo" | "video" }>
			>()
			.notNull()
			.default([]),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("services_slug_uidx").on(table.slug),
		index("services_category_idx").on(table.categoryId),
	],
);

/**
 * Completed Portfolio Works (past client events & bespoke cake showcases).
 * Powers both /works (event showcases) and /gallery (pure visual photo & video wall).
 */
export const works = pgTable(
	"works",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		slug: text("slug").notNull(),
		title: text("title").notNull(),
		summary: text("summary").notNull(),
		editorialBody: text("editorial_body"),
		eventDateLabel: text("event_date_label"),
		locationLabel: text("location_label"),
		coverImageUrl: text("cover_image_url").notNull(),
		coverImageAlt: text("cover_image_alt").notNull(),
		mediaItemsJson: jsonb("media_items_json")
			.$type<
				Array<{
					id: string;
					url: string;
					alt: string;
					caption?: string;
					mediaType: "photo" | "video";
				}>
			>()
			.notNull()
			.default([]),
		isFeatured: boolean("is_featured").notNull().default(false),
		isPublished: boolean("is_published").notNull().default(true),
		displayOrder: integer("display_order").notNull().default(1),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("works_slug_uidx").on(table.slug),
		index("works_published_order_idx").on(
			table.isPublished,
			table.displayOrder,
		),
	],
);

/**
 * Many-to-many link allowing a Work to be tagged to multiple Service Categories (§2.3).
 */
export const workCategoryLinks = pgTable(
	"work_category_links",
	{
		workId: uuid("work_id")
			.notNull()
			.references(() => works.id, { onDelete: "cascade" }),
		categoryId: uuid("category_id")
			.notNull()
			.references(() => serviceCategories.id, { onDelete: "cascade" }),
	},
	(table) => [primaryKey({ columns: [table.workId, table.categoryId] })],
);

/**
 * CMS-managed FAQs (UI-PUB-09, UI-ADM-12).
 */
export const faqs = pgTable(
	"faqs",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		category: text("category").notNull(),
		question: text("question").notNull(),
		answer: text("answer").notNull(),
		displayOrder: integer("display_order").notNull().default(1),
		isPublished: boolean("is_published").notNull().default(true),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("faqs_order_idx").on(table.isPublished, table.displayOrder),
	],
);

/**
 * Versioned Legal Documents (UI-PUB-10, UI-ADM-12 — never fabricated).
 */
export const legalDocuments = pgTable(
	"legal_documents",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		slug: text("slug").notNull(),
		title: text("title").notNull(),
		version: text("version").notNull().default("1.0"),
		bodyMarkdown: text("body_markdown").notNull().default(""),
		isPublished: boolean("is_published").notNull().default(false),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		updatedByUserId: text("updated_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("legal_documents_slug_uidx").on(table.slug)],
);

/**
 * Guest Consultation & Event Enquiries (FR-17, API-04 — no account required).
 */
export const enquiries = pgTable(
	"enquiries",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		fullName: text("full_name").notNull(),
		email: text("email").notNull(),
		phone: text("phone").notNull(),
		categorySlug: text("category_slug").notNull(),
		contextType: text("context_type").notNull().default("general"), // general | service | work | event
		contextSlug: text("context_slug"),
		eventDateText: text("event_date_text"),
		guestCountText: text("guest_count_text"),
		notes: text("notes").notNull(),
		status: text("status").notNull().default("new"), // new | contacted | quoted | converted | archived
		staffNotes: text("staff_notes"),
		assignedToUserId: text("assigned_to_user_id").references(() => users.id, {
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
		index("enquiries_status_created_idx").on(table.status, table.createdAt),
		index("enquiries_category_idx").on(table.categorySlug),
	],
);

/**
 * Media Library metadata & R2 quota tracking (FR-08, ARC-18 — zero media bytes in DB).
 */
export const mediaAssets = pgTable(
	"media_assets",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		storageKey: text("storage_key").notNull(),
		bucket: text("bucket").notNull().default("public"), // public | private
		publicUrl: text("public_url"),
		fileName: text("file_name").notNull(),
		mimeType: text("mime_type").notNull(),
		sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
		width: integer("width"),
		height: integer("height"),
		altText: text("alt_text").notNull().default(""),
		status: text("status").notNull().default("pending"), // pending | ready | archived
		isReferenced: boolean("is_referenced").notNull().default(false),
		uploadedByUserId: text("uploaded_by_user_id").references(() => users.id, {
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
		uniqueIndex("media_assets_storage_key_uidx").on(table.storageKey),
		index("media_assets_status_idx").on(table.status),
	],
);

/**
 * Durable Event Outbox for event-driven public cache publishing & notifications (§8.5, §15.3, ARC-05).
 * No continuous DB polling: dispatched immediately post-commit + bounded startup recovery.
 */
export const outboxEvents = pgTable(
	"outbox_events",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		eventType: text("event_type").notNull(), // e.g. 'cms.published', 'enquiry.created'
		aggregateType: text("aggregate_type").notNull(),
		aggregateId: text("aggregate_id").notNull(),
		payloadJson: jsonb("payload_json")
			.$type<Record<string, unknown>>()
			.notNull()
			.default({}),
		status: text("status").notNull().default("pending"), // pending | processed | failed
		attempts: integer("attempts").notNull().default(0),
		lastError: text("last_error"),
		processedAt: timestamp("processed_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("outbox_events_status_created_idx").on(table.status, table.createdAt),
	],
);

/**
 * Versioned Public Read Projections & Atomic Pointers (§15.3, FR-18).
 * Never stores drafts or private records.
 */
export const publishProjections = pgTable(
	"publish_projections",
	{
		projectionKey: text("projection_key").primaryKey(), // e.g. 'bootstrap', 'services', 'works', 'gallery', 'faqs', 'page:home'
		version: integer("version").notNull().default(1),
		etag: text("etag").notNull(),
		r2ObjectKey: text("r2_object_key"),
		payloadJson: jsonb("payload_json")
			.$type<Record<string, unknown>>()
			.notNull(),
		publishedAt: timestamp("published_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("publish_projections_published_at_idx").on(table.publishedAt),
	],
);
