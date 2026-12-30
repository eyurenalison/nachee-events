import { z } from "zod";

export const courseStatusSchema = z.enum(["draft", "published", "archived"]);
export const cohortStatusSchema = z.enum([
	"enrolling",
	"in_progress",
	"completed",
	"closed",
]);

export const courseLessonSchema = z.object({
	id: z.string().min(1).max(64),
	title: z.string().min(2).max(160),
	durationLabel: z.string().min(2).max(40),
	summary: z.string().max(1000).default(""),
	mediaAssetId: z.string().max(120).optional(),
	captionsUrl: z.string().max(600).optional(),
	chapters: z
		.array(
			z.object({
				label: z.string().min(1).max(100),
				timeSeconds: z.number().nonnegative(),
			}),
		)
		.optional(),
});

export const courseModuleSchema = z.object({
	id: z.string().min(1).max(64),
	title: z.string().min(2).max(160),
	releaseWeek: z.number().int().min(1).max(52).default(1),
	lessons: z.array(courseLessonSchema).min(1),
});

export const createCourseSchema = z.object({
	slug: z
		.string()
		.min(2)
		.max(140)
		.regex(/^[a-z0-9-]+$/),
	title: z.string().min(3).max(160),
	subtitle: z.string().min(3).max(240),
	category: z.string().min(2).max(80).default("Events & Baking"),
	instructorName: z.string().min(2).max(120),
	coverImageUrl: z.string().max(600).optional().nullable(),
	summary: z.string().min(5).max(1200),
	status: courseStatusSchema.default("draft"),
});

export const publishCourseVersionSchema = z.object({
	modules: z.array(courseModuleSchema).min(1),
	completionThresholdPct: z.number().int().min(50).max(100).default(80),
});

export const createCohortSchema = z.object({
	courseId: z.string().uuid(),
	courseVersionId: z.string().uuid(),
	name: z.string().min(3).max(140),
	startDateLabel: z.string().min(2).max(100),
	priceMinor: z.number().int().nonnegative(),
	currency: z.enum(["NGN", "USD", "GBP"]).default("NGN"),
	capacity: z.number().int().min(1).max(5000).default(40),
	releaseMode: z.enum(["all_at_once", "drip_weekly"]).default("all_at_once"),
});

export const updateLessonProgressSchema = z.object({
	watchedSeconds: z.number().int().nonnegative(),
	durationSeconds: z.number().int().positive(),
	lastPositionSeconds: z.number().int().nonnegative(),
	completed: z.boolean().optional(),
});

export const mediaJobCallbackSchema = z.object({
	jobId: z.string().uuid(),
	status: z.enum(["processing", "ready", "failed", "quarantined"]),
	probeSummary: z.record(z.string(), z.unknown()).optional(),
	outputRenditions: z
		.array(
			z.object({
				profileCode: z.string(),
				height: z.number().int().positive(),
				manifestKey: z.string(),
				advertisedInMvp: z.boolean(),
			}),
		)
		.optional(),
	errorMessage: z.string().max(1000).optional(),
});

/**
 * FFprobe intelligent processing decision (B-07, B-08, GATE-04):
 * Stream-copy if already H.264/AAC and <= 720p; otherwise transcode to max 720p on Cloud Run.
 */
export function decideTranscodeStrategy(probe: {
	videoCodec: string;
	audioCodec: string;
	height: number;
	bitrateKbps?: number;
}): {
	action: "stream_copy" | "transcode_720p";
	targetMaxHeight: 720;
	reason: string;
} {
	const isH264 =
		probe.videoCodec.toLowerCase() === "h264" ||
		probe.videoCodec.toLowerCase() === "avc1";
	const isAac = probe.audioCodec.toLowerCase() === "aac";
	const withinHeight = probe.height > 0 && probe.height <= 720;
	const withinBitrate = !probe.bitrateKbps || probe.bitrateKbps <= 3500;

	if (isH264 && isAac && withinHeight && withinBitrate) {
		return {
			action: "stream_copy",
			targetMaxHeight: 720,
			reason:
				"Source is already compliant H.264/AAC <= 720p; stream-copy to HLS.",
		};
	}
	return {
		action: "transcode_720p",
		targetMaxHeight: 720,
		reason: `Source (${probe.videoCodec}/${probe.audioCodec}, ${probe.height}p) requires 720p max H.264/AAC HLS transcode.`,
	};
}

/**
 * Default encoding profiles seeded for MVP + future ABR (B-08, GATE-06).
 * Only 720p_mvp is advertised in MVP.
 */
export const DEFAULT_ENCODING_PROFILES = [
	{
		code: "720p_mvp",
		label: "720p HD (MVP Single Rendition)",
		maxHeight: 720,
		videoBitrateKbps: 2400,
		audioBitrateKbps: 128,
		enabledForMvp: true,
	},
	{
		code: "360p_future",
		label: "360p Data Saver (Post-MVP ABR)",
		maxHeight: 360,
		videoBitrateKbps: 750,
		audioBitrateKbps: 96,
		enabledForMvp: false,
	},
	{
		code: "480p_future",
		label: "480p SD (Post-MVP ABR)",
		maxHeight: 480,
		videoBitrateKbps: 1200,
		audioBitrateKbps: 128,
		enabledForMvp: false,
	},
	{
		code: "1080p_future",
		label: "1080p Full HD (Post-MVP ABR)",
		maxHeight: 1080,
		videoBitrateKbps: 4500,
		audioBitrateKbps: 128,
		enabledForMvp: false,
	},
] as const;
