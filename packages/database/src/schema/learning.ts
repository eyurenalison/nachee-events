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
import { mediaAssets } from "./cms.js";

export interface CourseLessonDefinition {
	id: string;
	title: string;
	durationLabel: string;
	summary: string;
	mediaAssetId?: string;
	captionsUrl?: string;
	chapters?: Array<{ label: string; timeSeconds: number }>;
}

export interface CourseModuleDefinition {
	id: string;
	title: string;
	releaseWeek: number;
	lessons: CourseLessonDefinition[];
}

/**
 * Courses catalogue (P07-T02, UI-PUB-05, UI-ADM-07).
 */
export const courses = pgTable(
	"courses",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		slug: text("slug").notNull(),
		title: text("title").notNull(),
		subtitle: text("subtitle").notNull(),
		category: text("category").notNull().default("Events & Baking"),
		instructorName: text("instructor_name").notNull(),
		coverImageUrl: text("cover_image_url"),
		summary: text("summary").notNull(),
		status: text("status").notNull().default("draft"), // draft | published | archived
		activeVersionNumber: integer("active_version_number").notNull().default(1),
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
	(table) => [uniqueIndex("courses_slug_uidx").on(table.slug)],
);

/**
 * Immutable Course Versions (B-11, P07-T02).
 * Cohorts & enrollments pin to a specific versionId so future edits never disrupt active learners.
 */
export const courseVersions = pgTable(
	"course_versions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		courseId: uuid("course_id")
			.notNull()
			.references(() => courses.id, { onDelete: "cascade" }),
		versionNumber: integer("version_number").notNull(),
		modulesJson: jsonb("modules_json")
			.$type<CourseModuleDefinition[]>()
			.notNull()
			.default([]),
		completionThresholdPct: integer("completion_threshold_pct")
			.notNull()
			.default(80),
		isPublished: boolean("is_published").notNull().default(true),
		createdByUserId: text("created_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("course_versions_course_ver_uidx").on(
			table.courseId,
			table.versionNumber,
		),
	],
);

/**
 * Scheduled Cohorts pinned to an immutable Course Version (P07-T02, UI-ADM-07).
 */
export const cohorts = pgTable(
	"cohorts",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		courseId: uuid("course_id")
			.notNull()
			.references(() => courses.id, { onDelete: "cascade" }),
		courseVersionId: uuid("course_version_id")
			.notNull()
			.references(() => courseVersions.id, { onDelete: "restrict" }),
		name: text("name").notNull(),
		startDateLabel: text("start_date_label").notNull(),
		accessEndsAt: timestamp("access_ends_at", { withTimezone: true }),
		priceMinor: integer("price_minor").notNull(),
		currency: text("currency").notNull().default("NGN"),
		capacity: integer("capacity").notNull().default(40),
		seatsReserved: integer("seats_reserved").notNull().default(0),
		releaseMode: text("release_mode").notNull().default("all_at_once"), // all_at_once | drip_weekly
		status: text("status").notNull().default("enrolling"), // enrolling | in_progress | completed | closed
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("cohorts_course_status_idx").on(table.courseId, table.status),
	],
);

/**
 * Verified Learner Enrollments (requires verified account + paid entitlement; B-11, UI-ADM-08).
 */
export const enrollments = pgTable(
	"enrollments",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		cohortId: uuid("cohort_id")
			.notNull()
			.references(() => cohorts.id, { onDelete: "restrict" }),
		courseVersionId: uuid("course_version_id")
			.notNull()
			.references(() => courseVersions.id, { onDelete: "restrict" }),
		paymentIntentId: text("payment_intent_id"),
		status: text("status").notNull().default("pending_payment"), // pending_payment | active | expired | revoked
		progressPct: integer("progress_pct").notNull().default(0),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("enrollments_user_cohort_uidx").on(
			table.userId,
			table.cohortId,
		),
	],
);

/**
 * Batched Lesson Progress (updated every 60-120s during active playback; P07-T08).
 */
export const lessonProgress = pgTable(
	"lesson_progress",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		enrollmentId: uuid("enrollment_id")
			.notNull()
			.references(() => enrollments.id, { onDelete: "cascade" }),
		lessonId: text("lesson_id").notNull(),
		watchedSeconds: integer("watched_seconds").notNull().default(0),
		durationSeconds: integer("duration_seconds").notNull().default(0),
		lastPositionSeconds: integer("last_position_seconds").notNull().default(0),
		completed: boolean("completed").notNull().default(false),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("lesson_progress_enrollment_lesson_uidx").on(
			table.enrollmentId,
			table.lessonId,
		),
	],
);

/**
 * Idempotent Completion Certificates with opaque verification code (P07-T08, UI-LMS-05).
 */
export const certificates = pgTable(
	"certificates",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		enrollmentId: uuid("enrollment_id")
			.notNull()
			.references(() => enrollments.id, { onDelete: "cascade" }),
		certificateCode: text("certificate_code").notNull(),
		learnerName: text("learner_name").notNull(),
		courseTitle: text("course_title").notNull(),
		cohortName: text("cohort_name").notNull(),
		privateAssetKey: text("private_asset_key"),
		issuedAt: timestamp("issued_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("certificates_enrollment_uidx").on(table.enrollmentId),
		uniqueIndex("certificates_code_uidx").on(table.certificateCode),
	],
);

/**
 * Configurable Encoding Profiles (B-08, GATE-06).
 * Only 720p_mvp is enabled in MVP; 360p/480p/1080p exist for future ABR activation.
 */
export const encodingProfiles = pgTable(
	"encoding_profiles",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		code: text("code").notNull(),
		label: text("label").notNull(),
		maxHeight: integer("max_height").notNull(),
		videoBitrateKbps: integer("video_bitrate_kbps").notNull(),
		audioBitrateKbps: integer("audio_bitrate_kbps").notNull().default(128),
		enabledForMvp: boolean("enabled_for_mvp").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("encoding_profiles_code_uidx").on(table.code)],
);

/**
 * On-demand Cloud Run FFmpeg/FFprobe Media Processing Jobs (P07-T04, P07-T05).
 */
export const mediaProcessingJobs = pgTable(
	"media_processing_jobs",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		mediaAssetId: uuid("media_asset_id")
			.notNull()
			.references(() => mediaAssets.id, { onDelete: "cascade" }),
		jobType: text("job_type").notNull(), // ffprobe_copy | transcode_720p
		status: text("status").notNull().default("queued"), // queued | processing | ready | failed | quarantined
		cloudRunExecutionId: text("cloud_run_execution_id"),
		probeSummaryJson: jsonb("probe_summary_json")
			.$type<Record<string, unknown>>()
			.notNull()
			.default({}),
		outputRenditionsJson: jsonb("output_renditions_json")
			.$type<
				Array<{
					profileCode: string;
					height: number;
					manifestKey: string;
					advertisedInMvp: boolean;
				}>
			>()
			.notNull()
			.default([]),
		errorMessage: text("error_message"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
	},
	(table) => [
		index("media_processing_jobs_asset_status_idx").on(
			table.mediaAssetId,
			table.status,
		),
	],
);

/**
 * Bounded Signed Private HLS Playback Leases tied to active single learning session (P07-T08, GATE-05).
 */
export const playbackLeases = pgTable(
	"playback_leases",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		enrollmentId: uuid("enrollment_id")
			.notNull()
			.references(() => enrollments.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		lessonId: text("lesson_id").notNull(),
		mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, {
			onDelete: "set null",
		}),
		sessionBindingHash: text("session_binding_hash").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		revokedAt: timestamp("revoked_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("playback_leases_enrollment_user_idx").on(
			table.enrollmentId,
			table.userId,
		),
	],
);
