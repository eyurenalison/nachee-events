import {
	boolean,
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.js";

/**
 * Per-user notification & marketing consent preferences (FR-15 / ARC-21 / P08-T02).
 */
export const notificationPreferences = pgTable(
	"notification_preferences",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		inAppEnabled: boolean("in_app_enabled").notNull().default(true),
		transactionalEmailEnabled: boolean("transactional_email_enabled")
			.notNull()
			.default(true),
		cohortAnnouncementsEmail: boolean("cohort_announcements_email")
			.notNull()
			.default(true),
		eventRemindersEmail: boolean("event_reminders_email")
			.notNull()
			.default(true),
		marketingConsent: boolean("marketing_consent").notNull().default(false),
		marketingConsentUpdatedAt: timestamp("marketing_consent_updated_at", {
			withTimezone: true,
		}),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("notification_prefs_user_uidx").on(table.userId)],
);

/**
 * Admin Email Campaigns & Segmentation (FR-15 / ARC-21 / UI-ADM-13).
 * Allowed segments: events | learners | cohorts | enquiries | booking_clients (NO shop segment).
 */
export const emailCampaigns = pgTable(
	"email_campaigns",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		name: text("name").notNull(),
		segmentType: text("segment_type").notNull(), // events | learners | cohorts | enquiries | booking_clients | individual
		segmentFilterId: text("segment_filter_id"), // optional cohortId or eventId
		templateKey: text("template_key").notNull().default("cohort_announcement"),
		subject: text("subject").notNull(),
		previewText: text("preview_text"),
		bodyMarkdown: text("body_markdown").notNull(),
		status: text("status").notNull().default("draft"), // draft | scheduled | sending | sent | failed
		scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
		sentAt: timestamp("sent_at", { withTimezone: true }),
		recipientCount: integer("recipient_count").notNull().default(0),
		deliveredCount: integer("delivered_count").notNull().default(0),
		suppressedCount: integer("suppressed_count").notNull().default(0),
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
		index("email_campaigns_status_idx").on(table.status),
		index("email_campaigns_segment_idx").on(table.segmentType),
	],
);
