import { create } from "zustand";
import { persist } from "zustand/middleware";
import { COURSES_API_ORIGIN } from "../lib/learner-auth";

export interface CourseProgressState {
	completedLessonIds: string[];
	lastLessonId?: string;
	certificateCode?: string;
	updatedAt: string;
}

export interface LearnerEnrollmentRecord {
	cohortSlug: string;
	enrolledAt: string;
	paymentReference: string;
	mode: "live_payment" | "sandbox_test";
}

interface LearnerStateByUser {
	enrollments: LearnerEnrollmentRecord[];
	progressByCourseSlug: Record<string, CourseProgressState>;
}

interface EnrollmentStoreState {
	byUserId: Record<string, LearnerStateByUser>;
	hydratingUserId: string | null;
	hydrateEnrollments: (userId: string) => Promise<void>;
	isEnrolledInCohort: (
		userId: string | undefined,
		cohortSlug: string,
	) => boolean;
	getEnrolledCohorts: (userId: string | undefined) => LearnerEnrollmentRecord[];
	enrollInCohort: (
		userId: string,
		record: Omit<LearnerEnrollmentRecord, "enrolledAt">,
	) => void;
	markLessonComplete: (
		userId: string,
		courseSlug: string,
		lessonId: string,
		totalLessons: number,
	) => { newlyIssuedCertificateCode: string | null };
	setLastWatchedLesson: (
		userId: string,
		courseSlug: string,
		lessonId: string,
	) => void;
	getCourseProgress: (
		userId: string | undefined,
		courseSlug: string,
	) => CourseProgressState;
}

const EMPTY_USER_STATE: LearnerStateByUser = {
	enrollments: [],
	progressByCourseSlug: {},
};

const EMPTY_PROGRESS: CourseProgressState = {
	completedLessonIds: [],
	updatedAt: "",
};

export const useEnrollmentStore = create<EnrollmentStoreState>()(
	persist(
		(set, get) => ({
			byUserId: {},
			hydratingUserId: null,

			hydrateEnrollments: async (userId: string) => {
				if (!userId || get().hydratingUserId === userId) return;
				set({ hydratingUserId: userId });
				try {
					const res = await fetch(
						`${COURSES_API_ORIGIN}/v1/learning/my-courses`,
						{
							credentials: "include",
							headers: { Accept: "application/json" },
						},
					);
					if (!res.ok) return;
					const data = (await res.json()) as {
						enrollments?: Array<{
							cohortSlug?: string;
							cohortId?: string;
							enrolledAt?: string;
							status?: string;
						}>;
					};
					const liveItems = (data.enrollments ?? []).filter(
						(e) =>
							e.cohortSlug &&
							(e.status === "active" || e.status === "completed"),
					);
					if (liveItems.length === 0) return;

					set((state) => {
						const prevUser = state.byUserId[userId] ?? EMPTY_USER_STATE;
						const existingSlugs = new Set(
							prevUser.enrollments.map((e) => e.cohortSlug),
						);
						const merged = [...prevUser.enrollments];
						for (const item of liveItems) {
							if (item.cohortSlug && !existingSlugs.has(item.cohortSlug)) {
								merged.push({
									cohortSlug: item.cohortSlug,
									enrolledAt: item.enrolledAt ?? new Date().toISOString(),
									paymentReference: "VERIFIED-LIVE",
									mode: "live_payment",
								});
							}
						}
						return {
							byUserId: {
								...state.byUserId,
								[userId]: {
									...prevUser,
									enrollments: merged,
								},
							},
						};
					});
				} catch {
					// Keep persisted state on offline / sandbox fallback
				} finally {
					set({ hydratingUserId: null });
				}
			},

			isEnrolledInCohort: (userId, cohortSlug) => {
				if (!userId) return false;
				const userState = get().byUserId[userId];
				if (!userState) return false;
				return userState.enrollments.some((e) => e.cohortSlug === cohortSlug);
			},

			getEnrolledCohorts: (userId) => {
				if (!userId) return [];
				return get().byUserId[userId]?.enrollments ?? [];
			},

			enrollInCohort: (userId, record) => {
				set((state) => {
					const prevUser = state.byUserId[userId] ?? EMPTY_USER_STATE;
					if (
						prevUser.enrollments.some((e) => e.cohortSlug === record.cohortSlug)
					) {
						return state;
					}
					return {
						byUserId: {
							...state.byUserId,
							[userId]: {
								...prevUser,
								enrollments: [
									{
										...record,
										enrolledAt: new Date().toISOString(),
									},
									...prevUser.enrollments,
								],
							},
						},
					};
				});
			},

			markLessonComplete: (userId, courseSlug, lessonId, totalLessons) => {
				const prevUser = get().byUserId[userId] ?? EMPTY_USER_STATE;
				const prevCourse =
					prevUser.progressByCourseSlug[courseSlug] ?? EMPTY_PROGRESS;
				const nextCompleted = prevCourse.completedLessonIds.includes(lessonId)
					? prevCourse.completedLessonIds
					: [...prevCourse.completedLessonIds, lessonId];
				const pct =
					totalLessons > 0
						? Math.round((nextCompleted.length / totalLessons) * 100)
						: 0;
				let newlyIssuedCertificateCode: string | null = null;
				let nextCert = prevCourse.certificateCode;
				if (pct >= 80 && !nextCert) {
					nextCert = `NACHEE-${Date.now().toString(36).toUpperCase()}`;
					newlyIssuedCertificateCode = nextCert;
				}

				set((state) => ({
					byUserId: {
						...state.byUserId,
						[userId]: {
							...(state.byUserId[userId] ?? EMPTY_USER_STATE),
							progressByCourseSlug: {
								...(state.byUserId[userId]?.progressByCourseSlug ?? {}),
								[courseSlug]: {
									completedLessonIds: nextCompleted,
									lastLessonId: lessonId,
									certificateCode: nextCert,
									updatedAt: new Date().toISOString(),
								},
							},
						},
					},
				}));

				return { newlyIssuedCertificateCode };
			},

			setLastWatchedLesson: (userId, courseSlug, lessonId) => {
				set((state) => {
					const prevUser = state.byUserId[userId] ?? EMPTY_USER_STATE;
					const prevCourse =
						prevUser.progressByCourseSlug[courseSlug] ?? EMPTY_PROGRESS;
					return {
						byUserId: {
							...state.byUserId,
							[userId]: {
								...prevUser,
								progressByCourseSlug: {
									...prevUser.progressByCourseSlug,
									[courseSlug]: {
										...prevCourse,
										lastLessonId: lessonId,
										updatedAt: new Date().toISOString(),
									},
								},
							},
						},
					};
				});
			},

			getCourseProgress: (userId, courseSlug) => {
				if (!userId) return EMPTY_PROGRESS;
				return (
					get().byUserId[userId]?.progressByCourseSlug[courseSlug] ??
					EMPTY_PROGRESS
				);
			},
		}),
		{
			name: "nachee-learner-enrollments-v1",
			partialize: (state) => ({ byUserId: state.byUserId }),
		},
	),
);
