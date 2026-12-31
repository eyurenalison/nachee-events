import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	CATALOG_COHORTS,
	CATALOG_COURSES,
	countCourseRuntimeMinutes,
	countLessons,
	formatRuntime,
	pluralize,
} from "@/data/catalog";
import {
	COURSES_API_ORIGIN,
	evaluatePasswordStrength,
	parseSafeRedirect,
} from "@/lib/learner-auth";
import { useEnrollmentStore } from "@/stores/enrollment-store";

describe("Courses 4-Level Hierarchy (Cohort -> Courses -> Modules -> Lessons)", () => {
	it("maps every course to an existing parent cohort with modules, lessons, and a free preview", () => {
		const cohortSlugs = new Set(CATALOG_COHORTS.map((c) => c.slug));
		expect(CATALOG_COHORTS.length).toBeGreaterThanOrEqual(2);
		expect(CATALOG_COURSES.length).toBeGreaterThanOrEqual(2);

		for (const course of CATALOG_COURSES) {
			expect(cohortSlugs.has(course.cohortSlug)).toBe(true);
			expect(course.modules.length).toBeGreaterThan(0);
			const allLessons = course.modules.flatMap((m) => m.lessons);
			expect(allLessons.length).toBeGreaterThan(0);

			const previewLesson = allLessons.find((l) => l.isFreePreview);
			expect(previewLesson).toBeDefined();
			expect(previewLesson?.previewVideoUrl).toBeTruthy();
		}
	});

	it("computes lesson counts, runtime formatting, and pluralization accurately", () => {
		const firstCourse = CATALOG_COURSES[0];
		expect(firstCourse).toBeDefined();
		if (!firstCourse) return;

		expect(countLessons(firstCourse.modules)).toBeGreaterThan(0);
		expect(countCourseRuntimeMinutes(firstCourse.modules)).toBeGreaterThan(0);
		expect(formatRuntime(firstCourse.modules)).toMatch(/\d+(h|m)/);
		expect(pluralize(1, "Course")).toBe("1 Course");
		expect(pluralize(3, "Lesson")).toBe("3 Lessons");
	});
});

describe("Learner Enrollment State Machine & Progress Store", () => {
	beforeEach(() => {
		useEnrollmentStore.setState({ byUserId: {}, hydratingUserId: null });
		vi.restoreAllMocks();
	});

	it("starts with zero fake enrollments and isolates cohorts strictly per learner", () => {
		const store = useEnrollmentStore.getState();
		const targetCohort =
			CATALOG_COHORTS[0]?.slug ?? "spring-2027-luxury-event-direction";

		expect(store.isEnrolledInCohort(undefined, targetCohort)).toBe(false);
		expect(store.isEnrolledInCohort("learner-a", targetCohort)).toBe(false);
		expect(store.getEnrolledCohorts("learner-a")).toHaveLength(0);

		store.enrollInCohort("learner-a", {
			cohortSlug: targetCohort,
			paymentReference: "PAY-TEST-001",
			mode: "sandbox_test",
		});

		expect(
			useEnrollmentStore
				.getState()
				.isEnrolledInCohort("learner-a", targetCohort),
		).toBe(true);
		// Learner B remains locked until they pay
		expect(
			useEnrollmentStore
				.getState()
				.isEnrolledInCohort("learner-b", targetCohort),
		).toBe(false);

		// Duplicate enrollment for same cohort is idempotent
		useEnrollmentStore.getState().enrollInCohort("learner-a", {
			cohortSlug: targetCohort,
			paymentReference: "PAY-TEST-002",
			mode: "live_payment",
		});
		expect(
			useEnrollmentStore.getState().getEnrolledCohorts("learner-a"),
		).toHaveLength(1);
	});

	it("tracks lesson progress, auto-resume, and issues verified certificate once at >= 80%", () => {
		const store = useEnrollmentStore.getState();
		const courseSlug =
			CATALOG_COURSES[0]?.slug ?? "luxury-wedding-planning-mastery";

		const r1 = store.markLessonComplete("learner-a", courseSlug, "l-1", 4);
		expect(r1.newlyIssuedCertificateCode).toBeNull();

		const r2 = useEnrollmentStore
			.getState()
			.markLessonComplete("learner-a", courseSlug, "l-2", 4);
		expect(r2.newlyIssuedCertificateCode).toBeNull();

		const r3 = useEnrollmentStore
			.getState()
			.markLessonComplete("learner-a", courseSlug, "l-3", 4);
		expect(r3.newlyIssuedCertificateCode).toBeNull(); // 75%

		const r4 = useEnrollmentStore
			.getState()
			.markLessonComplete("learner-a", courseSlug, "l-4", 4);
		expect(r4.newlyIssuedCertificateCode).toMatch(/^NACHEE-/);

		// Re-completing does not re-issue a new certificate code
		const repeat = useEnrollmentStore
			.getState()
			.markLessonComplete("learner-a", courseSlug, "l-4", 4);
		expect(repeat.newlyIssuedCertificateCode).toBeNull();

		const progress = useEnrollmentStore
			.getState()
			.getCourseProgress("learner-a", courseSlug);
		expect(progress.completedLessonIds).toHaveLength(4);
		expect(progress.lastLessonId).toBe("l-4");
		expect(progress.certificateCode).toBe(r4.newlyIssuedCertificateCode);
	});

	it("hydrates active live enrollments from /v1/learning/my-courses without duplicating", async () => {
		const targetCohort =
			CATALOG_COHORTS[1]?.slug ?? "march-2027-bespoke-cake-studio";
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue({
				ok: true,
				json: async () => ({
					enrollments: [
						{
							cohortSlug: targetCohort,
							status: "active",
							enrolledAt: "2026-12-30T10:00:00Z",
						},
						{
							cohortSlug: "cancelled-cohort",
							status: "cancelled",
						},
					],
				}),
			}),
		);

		await useEnrollmentStore.getState().hydrateEnrollments("learner-live");

		const enrolled = useEnrollmentStore
			.getState()
			.getEnrolledCohorts("learner-live");
		expect(enrolled).toHaveLength(1);
		expect(enrolled[0]?.cohortSlug).toBe(targetCohort);
		expect(enrolled[0]?.mode).toBe("live_payment");
	});
});

describe("Learner Auth Helpers", () => {
	it("normalizes COURSES_API_ORIGIN without a trailing /v1 or slash", () => {
		expect(COURSES_API_ORIGIN.endsWith("/v1")).toBe(false);
		expect(COURSES_API_ORIGIN.endsWith("/")).toBe(false);
	});

	it("evaluates password strength rules accurately", () => {
		expect(evaluatePasswordStrength("").isAcceptable).toBe(false);
		expect(evaluatePasswordStrength("short1").isAcceptable).toBe(false);
		expect(evaluatePasswordStrength("lowercase123").isAcceptable).toBe(false);

		const strong = evaluatePasswordStrength("Learner!Nachee2026");
		expect(strong.score).toBe(4);
		expect(strong.label).toBe("Strong");
		expect(strong.isAcceptable).toBe(true);
		expect(strong.rules.every((r) => r.met)).toBe(true);
	});

	it("parses plain and TanStack JSON-quoted ?redirect= params while blocking open redirects", () => {
		expect(
			parseSafeRedirect("?redirect=/cohorts/march-2027-bespoke-cake-studio"),
		).toBe("/cohorts/march-2027-bespoke-cake-studio");
		expect(
			parseSafeRedirect(
				"?redirect=%22%2Fcohorts%2Fmarch-2027-bespoke-cake-studio%22",
			),
		).toBe("/cohorts/march-2027-bespoke-cake-studio");
		expect(parseSafeRedirect("?redirect=https://evil.example.com")).toBeNull();
		expect(parseSafeRedirect("?redirect=//evil.example.com")).toBeNull();
		expect(parseSafeRedirect("")).toBeNull();
	});
});
