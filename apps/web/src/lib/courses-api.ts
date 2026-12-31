import { apiFetch } from "@/lib/api";
import type { CohortRecord, CourseRecord } from "@/stores/courses-store";

interface CreatedCourseApiResponse {
	course: { id: string; slug: string };
	version?: { id: string; versionNumber: number } | null;
}

interface PublishedVersionApiResponse {
	version: { id: string; versionNumber: number };
}

interface CreatedCohortApiResponse {
	cohort: { id: string };
}

function sanitizeSlug(raw: string): string {
	const clean = raw
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, "-")
		.replace(/^-+|-+$/g, "");
	return clean.length >= 2 ? clean.slice(0, 140) : `course-${Date.now()}`;
}

function mapModulesForApi(course: CourseRecord) {
	return course.modules.map((mod, idx) => {
		const weekMatch = mod.releaseLabel.match(/\d+/);
		const releaseWeek = weekMatch
			? Math.min(52, Math.max(1, Number(weekMatch[0])))
			: idx + 1;
		return {
			id: mod.id.slice(0, 64),
			title:
				mod.title.trim().length >= 2 ? mod.title.trim() : `Module ${idx + 1}`,
			releaseWeek,
			lessons:
				mod.lessons.length > 0
					? mod.lessons.map((l, lIdx) => ({
							id: l.id.slice(0, 64),
							title:
								l.title.trim().length >= 2
									? l.title.trim()
									: `Lesson ${lIdx + 1}`,
							durationLabel: `${Math.max(1, l.durationMinutes)}m`,
							summary: l.description.slice(0, 1000),
							...(l.videoAssetId ? { mediaAssetId: l.videoAssetId } : {}),
							...(l.captionsUrl && !l.captionsUrl.startsWith("blob:")
								? { captionsUrl: l.captionsUrl }
								: {}),
						}))
					: [
							{
								id: `les-${mod.id}-1`,
								title: "Lesson 1: Overview",
								durationLabel: "10m",
								summary: "",
							},
						],
		};
	});
}

/**
 * Persists a Course + its Curriculum Version to POST /v1/admin/courses and
 * POST /v1/admin/courses/:id/versions. Returns server UUIDs when online, or
 * null on graceful offline fallback.
 */
export async function syncCourseToApi(
	course: CourseRecord,
	publishVersion: boolean,
): Promise<{
	serverCourseId: string;
	serverVersionId: string | null;
} | null> {
	try {
		let serverCourseId = course.serverCourseId;
		let serverVersionId = course.serverVersionId ?? null;

		if (!serverCourseId) {
			const created = await apiFetch<CreatedCourseApiResponse>(
				"/v1/admin/courses",
				{
					method: "POST",
					body: JSON.stringify({
						slug: sanitizeSlug(course.slug || course.title),
						title:
							course.title.trim().length >= 3
								? course.title.trim()
								: `${course.title.trim()} Course`,
						subtitle:
							course.subtitle.trim().length >= 3
								? course.subtitle.trim()
								: "Cohort masterclass by Nachee Events",
						category: course.category.trim() || "Events & Baking",
						instructorName:
							course.instructorName.trim() || "Nachee Events Studio",
						coverImageUrl:
							course.thumbnailUrl && !course.thumbnailUrl.startsWith("blob:")
								? course.thumbnailUrl
								: null,
						summary:
							course.summary.trim().length >= 5
								? course.summary.trim()
								: "Structured cohort-based course by Nachee Events.",
						status: publishVersion ? "published" : course.status,
					}),
				},
			);
			serverCourseId = created.course.id;
			serverVersionId = created.version?.id ?? null;
		}

		if (serverCourseId && course.modules.length > 0) {
			const verRes = await apiFetch<PublishedVersionApiResponse>(
				`/v1/admin/courses/${serverCourseId}/versions`,
				{
					method: "POST",
					body: JSON.stringify({
						modules: mapModulesForApi(course),
						completionThresholdPct: Math.min(
							100,
							Math.max(50, course.completionThresholdPercent || 80),
						),
					}),
				},
			);
			serverVersionId = verRes.version.id;
		}

		return { serverCourseId, serverVersionId };
	} catch {
		return null;
	}
}

/**
 * Persists a Cohort to POST /v1/admin/cohorts when linked to a persisted course & version.
 */
export async function syncCohortToApi(
	cohort: CohortRecord,
	linkedCourse: CourseRecord | undefined,
): Promise<{ serverCohortId: string } | null> {
	try {
		if (!linkedCourse) return null;

		let courseId = linkedCourse.serverCourseId;
		let courseVersionId = linkedCourse.serverVersionId;

		if (!courseId || !courseVersionId) {
			const synced = await syncCourseToApi(linkedCourse, true);
			if (!synced?.serverCourseId || !synced.serverVersionId) return null;
			courseId = synced.serverCourseId;
			courseVersionId = synced.serverVersionId;
		}

		if (cohort.serverCohortId) {
			return { serverCohortId: cohort.serverCohortId };
		}

		const created = await apiFetch<CreatedCohortApiResponse>(
			"/v1/admin/cohorts",
			{
				method: "POST",
				body: JSON.stringify({
					courseId,
					courseVersionId,
					name:
						cohort.name.trim().length >= 3
							? cohort.name.trim()
							: `${cohort.name.trim()} Cohort`,
					startDateLabel:
						cohort.startDate || cohort.durationLabel || "Upcoming",
					priceMinor: Math.max(0, Math.round(cohort.priceMinor)),
					currency: cohort.currency,
					capacity: cohort.capacity ?? 500,
					releaseMode: "all_at_once",
				}),
			},
		);

		return { serverCohortId: created.cohort.id };
	} catch {
		return null;
	}
}
