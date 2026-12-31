import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LessonType = "video" | "reading" | "assignment";
export type CourseLevel =
	"Beginner" | "Intermediate" | "Advanced" | "All Levels";
export type CohortDeliveryMode =
	"Online Live + Recorded" | "Self-Paced Cohort" | "Hybrid Studio + Online";
export type CohortStatus =
	"draft" | "enrolling" | "in_progress" | "completed" | "archived";

export interface LessonItem {
	id: string;
	title: string;
	type: LessonType;
	durationMinutes: number;
	description: string;
	videoAssetId?: string;
	videoFileName?: string;
	videoPreviewUrl?: string;
	videoPosterUrl?: string;
	videoStatus: "none" | "uploaded" | "ready_720p";
	captionsFileName?: string;
	captionsUrl?: string;
	captionsCueCount?: number;
	resourceFileName?: string;
	resourcePreviewUrl?: string;
	resourceSizeBytes?: number;
	isFreePreview: boolean;
	isRequired: boolean;
}

export interface ModuleItem {
	id: string;
	title: string;
	description: string;
	releaseLabel: string;
	lessons: LessonItem[];
}

export interface CourseRecord {
	id: string;
	serverCourseId?: string;
	serverVersionId?: string;
	cohortId: string;
	slug: string;
	title: string;
	subtitle: string;
	category: string;
	level: CourseLevel;
	instructorName: string;
	instructorRole: string;
	thumbnailUrl: string;
	summary: string;
	learningOutcomes: string[];
	certificateEnabled: boolean;
	completionThresholdPercent: number;
	versionNumber: number;
	status: "draft" | "published";
	modules: ModuleItem[];
	updatedAt: string;
}

export type CohortTrack =
	"Event Management" | "Bespoke Baking" | "Corporate & Galas";

export interface CohortRecord {
	id: string;
	serverCohortId?: string;
	name: string;
	slug: string;
	track?: CohortTrack;
	thumbnailUrl: string;
	description: string;
	durationLabel: string;
	startDate: string;
	endDate: string;
	enrollmentDeadline: string;
	deliveryMode: CohortDeliveryMode;
	priceMinor: number;
	currency: "NGN";
	/** null = unlimited seats */
	capacity: number | null;
	seatsReserved: number;
	status: CohortStatus;
	updatedAt: string;
}

const INITIAL_COHORTS: CohortRecord[] = [
	{
		id: "coh-spring-2027",
		name: "Spring 2027 Luxury Event Direction Cohort",
		slug: "spring-2027-luxury-event-direction",
		thumbnailUrl: "/images/hero-luxury-bright.jpg",
		description:
			"An intensive 8-week cohort combining structured video masterclasses, live studio Q&As, and real-world wedding & corporate production playbooks.",
		durationLabel: "8 Weeks",
		startDate: "2027-02-15",
		endDate: "2027-04-12",
		enrollmentDeadline: "2027-02-10",
		deliveryMode: "Online Live + Recorded",
		priceMinor: 25_000_000,
		currency: "NGN",
		capacity: null,
		seatsReserved: 18,
		status: "enrolling",
		updatedAt: "2026-12-28T10:00:00Z",
	},
	{
		id: "coh-march-baking",
		name: "March 2027 Bespoke Cake & Sugar Floristry Cohort",
		slug: "march-2027-bespoke-cake-studio",
		thumbnailUrl: "/images/editorial-cake-bright.jpg",
		description:
			"A 6-week hands-on patisserie and sculptural cake engineering cohort led by the Nachee Baking Studio.",
		durationLabel: "6 Weeks",
		startDate: "2027-03-08",
		endDate: "2027-04-19",
		enrollmentDeadline: "2027-03-03",
		deliveryMode: "Hybrid Studio + Online",
		priceMinor: 18_500_000,
		currency: "NGN",
		capacity: null,
		seatsReserved: 11,
		status: "enrolling",
		updatedAt: "2026-12-28T10:00:00Z",
	},
];

const INITIAL_COURSES: CourseRecord[] = [
	{
		id: "crs-1",
		cohortId: "coh-spring-2027",
		slug: "luxury-wedding-planning-mastery",
		title: "Luxury Wedding Planning & Event Direction",
		subtitle:
			"From first client consultation to flawless wedding-day execution",
		category: "Weddings (Traditional & White)",
		level: "Intermediate",
		instructorName: "Nachee Events Lead Director",
		instructorRole: "Creative Director & Principal Planner",
		thumbnailUrl: "/images/hero-luxury-bright.jpg",
		summary:
			"End-to-end curriculum covering client discovery, vendor orchestration, run-of-show precision, and luxury floral production.",
		learningOutcomes: [
			"Design high-converting client consultation & discovery frameworks",
			"Build accurate production budgets, vendor contracts, and deposit schedules",
			"Direct multi-vendor wedding timelines with calm, zero-error precision",
		],
		certificateEnabled: true,
		completionThresholdPercent: 85,
		versionNumber: 1,
		status: "published",
		updatedAt: "2026-12-28T10:00:00Z",
		modules: [
			{
				id: "m-1",
				title: "Module 1: Discovery, Scope & Client Proposals",
				description:
					"Establish clear client expectations, pricing structures, and luxury hospitality standards.",
				releaseLabel: "Week 1",
				lessons: [
					{
						id: "l-1",
						title: "Consultation Architecture & Client Briefing",
						type: "video",
						durationMinutes: 18,
						description:
							"Walk through the exact Nachee discovery questionnaire and how to translate a couple's vision into a structured brief.",
						videoFileName: "m1-l1-consultation-architecture.mp4",
						videoStatus: "ready_720p",
						resourceFileName: "Client-Discovery-Checklist.pdf",
						isFreePreview: true,
						isRequired: true,
					},
					{
						id: "l-2",
						title: "Pricing, Margins & Deposit Schedules",
						type: "video",
						durationMinutes: 24,
						description:
							"Structure transparent quotations, milestone deposits, and contingency buffers for traditional and white weddings.",
						videoFileName: "m1-l2-pricing-deposits.mp4",
						videoStatus: "ready_720p",
						isFreePreview: false,
						isRequired: true,
					},
				],
			},
			{
				id: "m-2",
				title: "Module 2: Event-Day Direction & Vendor Flow",
				description:
					"Command the venue floor with master schedules, cue sheets, and contingency protocols.",
				releaseLabel: "Week 2",
				lessons: [
					{
						id: "l-3",
						title: "Building Master Run-of-Show Timelines",
						type: "video",
						durationMinutes: 22,
						description:
							"Coordinate catering, floral installations, lighting cues, and MC transitions down to the minute.",
						videoFileName: "m2-l1-master-timelines.mp4",
						videoStatus: "ready_720p",
						isFreePreview: false,
						isRequired: true,
					},
					{
						id: "l-4",
						title: "Practical Assignment: 300-Guest Production Sheet",
						type: "assignment",
						durationMinutes: 30,
						description:
							"Submit a complete vendor load-in and ceremony timeline for peer and instructor review.",
						videoStatus: "none",
						resourceFileName: "Run-of-Show-Template.pdf",
						isFreePreview: false,
						isRequired: true,
					},
				],
			},
		],
	},
	{
		id: "crs-2",
		cohortId: "coh-march-baking",
		slug: "sculptural-celebration-cake-craft",
		title: "Sculptural Celebration Cake & Sugar Floristry",
		subtitle:
			"Multi-tier cake engineering, sharp ganache, and delicate sugar florals",
		category: "Birthday Celebrations",
		level: "All Levels",
		instructorName: "Nachee Baking Studio",
		instructorRole: "Head Patisserie & Sugar Artist",
		thumbnailUrl: "/images/editorial-cake-bright.jpg",
		summary:
			"Master multi-tier cake engineering, razor-sharp matte fondant finishes, and delicate blush-plum sugar florals built to travel safely.",
		learningOutcomes: [
			"Engineer structurally sound 3-to-5 tier celebration cakes for tropical climates",
			"Achieve crisp, seamless ganache and matte fondant edges",
			"Craft lifelike wired sugar florals and modern architectural cake toppers",
		],
		certificateEnabled: true,
		completionThresholdPercent: 85,
		versionNumber: 1,
		status: "published",
		updatedAt: "2026-12-28T10:00:00Z",
		modules: [
			{
				id: "m-3",
				title: "Module 1: Internal Structure & Ganache Precision",
				description:
					"Build unshakeable cake foundations and silky chocolate ganache coats.",
				releaseLabel: "Week 1",
				lessons: [
					{
						id: "l-5",
						title: "Dowelling, Center-Rodding & Tier Engineering",
						type: "video",
						durationMinutes: 26,
						description:
							"Learn exact dowel placement, board sizing, and safe venue transport for tall celebration cakes.",
						videoFileName: "cake-m1-l1-tier-engineering.mp4",
						videoStatus: "ready_720p",
						isFreePreview: true,
						isRequired: true,
					},
				],
			},
		],
	},
];

interface CoursesStoreState {
	cohorts: CohortRecord[];
	courses: CourseRecord[];
	upsertCohort: (cohort: CohortRecord) => void;
	deleteCohort: (cohortId: string) => void;
	setCohortStatus: (cohortId: string, status: CohortStatus) => void;
	upsertCourse: (course: CourseRecord, publishNewVersion?: boolean) => void;
	deleteCourse: (courseId: string) => void;
	assignCourseToCohort: (courseId: string, cohortId: string) => void;
	reorderCourseInCohort: (
		cohortId: string,
		courseId: string,
		direction: -1 | 1,
	) => void;
}

export const useCoursesStore = create<CoursesStoreState>()(
	persist(
		(set) => ({
			cohorts: INITIAL_COHORTS,
			courses: INITIAL_COURSES,

			upsertCohort: (cohort) =>
				set((state) => {
					const exists = state.cohorts.some((c) => c.id === cohort.id);
					return {
						cohorts: exists
							? state.cohorts.map((c) => (c.id === cohort.id ? cohort : c))
							: [cohort, ...state.cohorts],
					};
				}),

			deleteCohort: (cohortId) =>
				set((state) => ({
					cohorts: state.cohorts.filter((c) => c.id !== cohortId),
					courses: state.courses.map((course) =>
						course.cohortId === cohortId ? { ...course, cohortId: "" } : course,
					),
				})),

			setCohortStatus: (cohortId, status) =>
				set((state) => ({
					cohorts: state.cohorts.map((c) =>
						c.id === cohortId
							? { ...c, status, updatedAt: new Date().toISOString() }
							: c,
					),
				})),

			upsertCourse: (course, publishNewVersion) =>
				set((state) => {
					const existing = state.courses.find((c) => c.id === course.id);
					const nextCourse: CourseRecord = {
						...course,
						versionNumber:
							existing && publishNewVersion
								? existing.versionNumber + 1
								: course.versionNumber,
						status: publishNewVersion ? "published" : course.status,
						updatedAt: new Date().toISOString(),
					};
					return {
						courses: existing
							? state.courses.map((c) => (c.id === course.id ? nextCourse : c))
							: [nextCourse, ...state.courses],
					};
				}),

			deleteCourse: (courseId) =>
				set((state) => ({
					courses: state.courses.filter((c) => c.id !== courseId),
				})),

			assignCourseToCohort: (courseId, cohortId) =>
				set((state) => ({
					courses: state.courses.map((c) =>
						c.id === courseId
							? { ...c, cohortId, updatedAt: new Date().toISOString() }
							: c,
					),
				})),

			reorderCourseInCohort: (cohortId, courseId, direction) =>
				set((state) => {
					const cohortIndices: number[] = [];
					state.courses.forEach((c, idx) => {
						if (c.cohortId === cohortId) cohortIndices.push(idx);
					});
					const pos = cohortIndices.findIndex(
						(i) => state.courses[i]?.id === courseId,
					);
					const targetPos = pos + direction;
					if (pos < 0 || targetPos < 0 || targetPos >= cohortIndices.length) {
						return state;
					}
					const fromIdx = cohortIndices[pos];
					const toIdx = cohortIndices[targetPos];
					if (fromIdx === undefined || toIdx === undefined) return state;
					const next = [...state.courses];
					const a = next[fromIdx];
					const b = next[toIdx];
					if (!a || !b) return state;
					next[fromIdx] = b;
					next[toIdx] = a;
					return { courses: next };
				}),
		}),
		{
			name: "nachee-courses-store-v2",
		},
	),
);

export function formatTotalCourseDuration(modules: ModuleItem[]): string {
	const totalMinutes = modules.reduce(
		(sum, m) =>
			sum + m.lessons.reduce((ls, l) => ls + (l.durationMinutes || 0), 0),
		0,
	);
	if (totalMinutes < 60) return `${totalMinutes}m`;
	const hrs = Math.floor(totalMinutes / 60);
	const mins = totalMinutes % 60;
	return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function countCourseLessons(modules: ModuleItem[]): number {
	return modules.reduce((sum, m) => sum + m.lessons.length, 0);
}
