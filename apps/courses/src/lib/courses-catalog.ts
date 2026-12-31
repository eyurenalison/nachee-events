import { useQuery } from "@tanstack/react-query";
import {
	CATALOG_COHORTS,
	CATALOG_COURSES,
	type CatalogCohort,
	type CatalogCourse,
} from "../data/catalog";
import { COURSES_API_ORIGIN } from "./learner-auth";

interface ApiCohortRow {
	id: string;
	courseId: string;
	name: string;
	slug?: string;
	startsAt?: string | null;
	endsAt?: string | null;
	priceMinor?: number | null;
	currency?: string | null;
	seatCapacity?: number | null;
	status?: string | null;
}

interface ApiCourseRow {
	id: string;
	slug: string;
	title: string;
	summary?: string | null;
	level?: string | null;
	instructorName?: string | null;
	thumbnailUrl?: string | null;
	cohorts?: ApiCohortRow[];
}

interface PublicCoursesApiResponse {
	courses?: ApiCourseRow[];
}

function formatNgnMinor(minor: number): string {
	const major = Math.round(minor / 100);
	return `₦${major.toLocaleString("en-NG")}`;
}

async function fetchCatalogWithFallback(): Promise<{
	cohorts: readonly CatalogCohort[];
	courses: readonly CatalogCourse[];
	source: "live" | "catalog";
}> {
	try {
		const res = await fetch(`${COURSES_API_ORIGIN}/v1/courses`, {
			headers: { Accept: "application/json" },
		});
		if (!res.ok) {
			return {
				cohorts: CATALOG_COHORTS,
				courses: CATALOG_COURSES,
				source: "catalog",
			};
		}
		const payload = (await res.json()) as PublicCoursesApiResponse;
		const apiCourses = payload.courses ?? [];
		if (apiCourses.length === 0) {
			return {
				cohorts: CATALOG_COHORTS,
				courses: CATALOG_COURSES,
				source: "catalog",
			};
		}

		// Merge live published DB courses/cohorts with structured catalog defaults
		const mergedCohorts: CatalogCohort[] = [...CATALOG_COHORTS];
		const mergedCourses: CatalogCourse[] = [...CATALOG_COURSES];
		const knownCohortSlugs = new Set(mergedCohorts.map((c) => c.slug));
		const knownCourseSlugs = new Set(mergedCourses.map((c) => c.slug));

		for (const apiCourse of apiCourses) {
			const primaryApiCohort = apiCourse.cohorts?.[0];
			const cohortSlug =
				primaryApiCohort?.slug ??
				`cohort-${apiCourse.slug}`.replace(/[^a-z0-9-]/gi, "-").toLowerCase();

			if (primaryApiCohort && !knownCohortSlugs.has(cohortSlug)) {
				const feeMinor = primaryApiCohort.priceMinor ?? 20_000_000;
				mergedCohorts.unshift({
					id: primaryApiCohort.id,
					slug: cohortSlug,
					name: primaryApiCohort.name,
					track: "Event Management",
					durationLabel: "Cohort Program",
					startDate: primaryApiCohort.startsAt
						? new Date(primaryApiCohort.startsAt).toLocaleDateString("en-US", {
								month: "short",
								day: "2-digit",
								year: "numeric",
							})
						: "Upcoming",
					endDate: primaryApiCohort.endsAt
						? new Date(primaryApiCohort.endsAt).toLocaleDateString("en-US", {
								month: "short",
								day: "2-digit",
								year: "numeric",
							})
						: "TBA",
					deliveryMode: "Online Live + Recorded",
					feeMinor,
					currency: "NGN",
					feeFormatted: formatNgnMinor(feeMinor),
					seatsLabel: primaryApiCohort.seatCapacity
						? `${primaryApiCohort.seatCapacity} Seats`
						: "Open Enrollment",
					image: apiCourse.thumbnailUrl || "/images/course-wedding.jpg",
					description:
						apiCourse.summary ||
						"Structured cohort program led by Nachee Events studio.",
					highlights: [
						"Private 720p HD video lessons",
						"Pinned immutable course curriculum",
						"Verified completion certificate",
					],
				});
				knownCohortSlugs.add(cohortSlug);
			}

			if (!knownCourseSlugs.has(apiCourse.slug)) {
				mergedCourses.unshift({
					id: apiCourse.id,
					cohortSlug,
					slug: apiCourse.slug,
					title: apiCourse.title,
					subtitle:
						apiCourse.summary ||
						"Structured cohort masterclass by Nachee Events",
					track: "Event Management",
					level: apiCourse.level || "All Levels",
					instructorName:
						apiCourse.instructorName || "Nachee Events Lead Director",
					instructorRole: "Nachee Events Studio",
					image: apiCourse.thumbnailUrl || "/images/course-wedding.jpg",
					summary:
						apiCourse.summary ||
						"Cohort-based training with practical production playbooks.",
					learningOutcomes: [
						"Master end-to-end event workflows and studio standards",
						"Apply real-world checklists, budgets, and timelines",
					],
					modules: [
						{
							id: `mod-${apiCourse.id}-1`,
							title: "Module 1: Foundations & Studio Orientation",
							releaseLabel: "Week 1",
							description: "Core principles and cohort roadmap.",
							lessons: [
								{
									id: `les-${apiCourse.id}-1`,
									title: "Welcome & Course Overview",
									type: "video",
									durationMinutes: 15,
									isFreePreview: true,
									summary:
										"Introduction to the curriculum, outcomes, and studio standards.",
								},
							],
						},
					],
				});
				knownCourseSlugs.add(apiCourse.slug);
			}
		}

		return {
			cohorts: mergedCohorts,
			courses: mergedCourses,
			source: "live",
		};
	} catch {
		return {
			cohorts: CATALOG_COHORTS,
			courses: CATALOG_COURSES,
			source: "catalog",
		};
	}
}

export function useCoursesCatalog() {
	const query = useQuery({
		queryKey: ["courses", "public", "catalog"],
		queryFn: fetchCatalogWithFallback,
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});

	return {
		cohorts: query.data?.cohorts ?? CATALOG_COHORTS,
		courses: query.data?.courses ?? CATALOG_COURSES,
		isLoading: query.isLoading,
		source: query.data?.source ?? "catalog",
	};
}
