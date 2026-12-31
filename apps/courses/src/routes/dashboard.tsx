import { Button, Reveal } from "@nachee/ui";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowRight,
	Award,
	Bell,
	BookOpen,
	Calendar,
	CheckCircle2,
	Clock,
	Compass,
	Layers,
	Lock,
	Play,
	User,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { useCoursesCatalog } from "@/lib/courses-catalog";
import { useEnrollmentStore } from "@/stores/enrollment-store";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import {
	type CatalogCohort,
	type CatalogCourse,
	countLessons,
	formatRuntime,
	pluralize,
} from "../data/catalog";

interface ResolvedEnrolledCohort {
	cohort: CatalogCohort;
	enrolledAt: string;
	courses: Array<{
		course: CatalogCourse;
		completedCount: number;
		totalLessons: number;
		progressPct: number;
		lastLessonId?: string;
		nextLessonTitle: string;
		certificateCode?: string;
		updatedAt: string;
	}>;
	completedLessons: number;
	totalLessons: number;
	progressPct: number;
}

function LearnerDashboardPage() {
	const { learner } = useLearnerAuthStore();
	const { cohorts, courses } = useCoursesCatalog();
	const byUserId = useEnrollmentStore((s) => s.byUserId);
	const hydrateEnrollments = useEnrollmentStore((s) => s.hydrateEnrollments);
	const navigate = useNavigate();

	useEffect(() => {
		if (learner?.id) {
			void hydrateEnrollments(learner.id);
		}
	}, [learner?.id, hydrateEnrollments]);

	const userState = learner ? byUserId[learner.id] : undefined;

	const enrolledCohorts = useMemo<ResolvedEnrolledCohort[]>(() => {
		if (!userState || userState.enrollments.length === 0) return [];
		const list: ResolvedEnrolledCohort[] = [];

		for (const enrollment of userState.enrollments) {
			const cohort = cohorts.find((c) => c.slug === enrollment.cohortSlug);
			if (!cohort) continue;

			const cohortCourses = courses
				.filter((c) => c.cohortSlug === cohort.slug)
				.map((course) => {
					const prog = userState.progressByCourseSlug[course.slug];
					const completedIds = prog?.completedLessonIds ?? [];
					const allLessons = course.modules.flatMap((m) => m.lessons);
					const total = allLessons.length;
					const pct =
						total > 0 ? Math.round((completedIds.length / total) * 100) : 0;

					const nextIncomplete =
						allLessons.find((l) => !completedIds.includes(l.id)) ??
						allLessons[0];
					const lastWatched = prog?.lastLessonId
						? allLessons.find((l) => l.id === prog.lastLessonId)
						: undefined;

					return {
						course,
						completedCount: completedIds.length,
						totalLessons: total,
						progressPct: pct,
						lastLessonId: lastWatched?.id ?? nextIncomplete?.id,
						nextLessonTitle:
							lastWatched?.title ??
							nextIncomplete?.title ??
							"Lesson 1: Getting Started",
						certificateCode: prog?.certificateCode,
						updatedAt: prog?.updatedAt ?? enrollment.enrolledAt,
					};
				});

			const completedLessons = cohortCourses.reduce(
				(s, item) => s + item.completedCount,
				0,
			);
			const totalLessons = cohortCourses.reduce(
				(s, item) => s + item.totalLessons,
				0,
			);

			list.push({
				cohort,
				enrolledAt: enrollment.enrolledAt,
				courses: cohortCourses,
				completedLessons,
				totalLessons,
				progressPct:
					totalLessons > 0
						? Math.round((completedLessons / totalLessons) * 100)
						: 0,
			});
		}
		return list;
	}, [userState, cohorts, courses]);

	if (!learner) {
		return (
			<div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
				<div className="rounded-3xl border border-border-subtle bg-canvas p-10 shadow-sm">
					<div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#f3eff8] text-purple-deep">
						<Lock className="size-6" />
					</div>
					<h1 className="font-heading mt-5 text-2xl font-bold text-ink">
						Sign in to access My Learning
					</h1>
					<p className="mt-2 text-sm text-ink-secondary">
						Access your enrolled cohorts, private 720p HD studio lessons,
						progress tracking, and verified certificates.
					</p>
					<div className="mt-6 flex flex-wrap items-center justify-center gap-3">
						<Button
							type="button"
							variant="deep"
							onClick={() => void navigate({ to: "/login" })}
						>
							Sign In
						</Button>
						<Button
							type="button"
							variant="outline"
							onClick={() => void navigate({ to: "/courses" })}
						>
							Browse Cohorts
						</Button>
					</div>
				</div>
			</div>
		);
	}

	const totalCompletedAcrossAll = enrolledCohorts.reduce(
		(s, ch) => s + ch.completedLessons,
		0,
	);
	const totalLessonsAcrossAll = enrolledCohorts.reduce(
		(s, ch) => s + ch.totalLessons,
		0,
	);

	const earnedCertificates = enrolledCohorts.flatMap((ch) =>
		ch.courses
			.filter((c) => Boolean(c.certificateCode))
			.map((c) => ({
				courseTitle: c.course.title,
				cohortName: ch.cohort.name,
				code: c.certificateCode as string,
			})),
	);

	// Most recently active course across all enrolled cohorts for "Continue Learning"
	const resumeTarget = enrolledCohorts
		.flatMap((ch) =>
			ch.courses.map((item) => ({ ...item, cohortName: ch.cohort.name })),
		)
		.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];

	return (
		<div className="min-h-svh bg-[#f5f3f8] pb-20">
			{/* Clean Editorial Greeting Bar */}
			<section className="border-b border-border-subtle bg-canvas px-4 py-7 sm:px-6 lg:px-8">
				<div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 md:flex-row md:items-center">
					<Reveal className="flex items-center gap-4">
						<div className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-[#160b24] font-heading text-lg font-bold text-pink-brand sm:size-14">
							{learner.initials}
						</div>
						<div className="min-w-0">
							<p className="font-mono text-[11px] uppercase tracking-[0.2em] text-purple-brand">
								My Learning Workspace
							</p>
							<h1 className="font-heading mt-0.5 truncate text-2xl font-bold text-ink sm:text-3xl">
								Welcome back, {learner.name.split(" ")[0]}
							</h1>
							<p className="truncate text-xs text-ink-muted">{learner.email}</p>
						</div>
					</Reveal>

					<div className="flex flex-wrap items-center gap-2.5">
						<Link
							to="/profile"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
						>
							<User className="size-3.5" />
							<span>Profile</span>
						</Link>
						<Link
							to="/notifications"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
						>
							<Bell className="size-3.5 text-purple-brand" />
							<span>Inbox</span>
						</Link>
						<Link
							to="/courses"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#160b24] px-4 text-xs font-semibold text-white hover:bg-purple-brand"
						>
							<span>Browse Cohorts</span>
							<ArrowRight className="size-3.5" />
						</Link>
					</div>
				</div>
			</section>

			<div className="mx-auto max-w-7xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
				{/* ================= EMPTY STATE (0 ENROLLED COHORTS) ================= */}
				{enrolledCohorts.length === 0 ? (
					<div className="space-y-8">
						<div className="rounded-3xl border border-border-subtle bg-canvas p-8 text-center shadow-xs sm:p-12">
							<div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#f3eff8] text-purple-deep">
								<Compass className="size-7" />
							</div>
							<h2 className="font-heading mt-4 text-2xl font-bold text-ink sm:text-3xl">
								Your learning workspace is ready
							</h2>
							<p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-secondary">
								You haven&apos;t enrolled in a cohort yet. Explore our open
								cohorts below, watch free preview lessons, and unlock full
								courses, modules, and verified completion certificates.
							</p>
							<div className="mt-6">
								<Link
									to="/courses"
									className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
								>
									<span>Browse All Cohorts</span>
									<ArrowRight className="size-4" />
								</Link>
							</div>
						</div>

						{/* Quick-Browse Open Cohorts Grid */}
						<div className="space-y-4">
							<div className="flex items-end justify-between gap-4">
								<div>
									<p className="text-xs font-semibold uppercase tracking-widest text-purple-brand">
										Open For Enrollment
									</p>
									<h3 className="font-heading mt-0.5 text-xl font-bold text-ink">
										Recommended Cohorts
									</h3>
								</div>
							</div>

							<div className="grid gap-6 md:grid-cols-3">
								{cohorts.map((cohort) => {
									const included = courses.filter(
										(c) => c.cohortSlug === cohort.slug,
									);
									const modCount = included.reduce(
										(s, c) => s + c.modules.length,
										0,
									);
									const lesCount = included.reduce(
										(s, c) => s + countLessons(c.modules),
										0,
									);

									return (
										<article
											key={cohort.slug}
											className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-canvas transition-all hover:-translate-y-0.5 hover:border-purple-brand/40 hover:shadow-md"
										>
											<Link
												to="/cohorts/$slug"
												params={{ slug: cohort.slug }}
												className="relative aspect-16/10 w-full overflow-hidden bg-subtle"
											>
												<img
													src={cohort.image}
													alt={cohort.name}
													className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
												/>
												<span className="absolute left-3 top-3 rounded-full bg-[#160b24]/90 px-3 py-1 font-mono text-[11px] font-semibold text-white">
													{cohort.durationLabel}
												</span>
											</Link>

											<div className="flex flex-1 flex-col justify-between p-5">
												<div className="space-y-2.5">
													<div className="flex items-center justify-between gap-2">
														<span className="rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-[11px] font-semibold text-purple-deep">
															{cohort.track}
														</span>
														<span className="font-mono text-sm font-bold text-purple-deep">
															{cohort.feeFormatted}
														</span>
													</div>
													<Link
														to="/cohorts/$slug"
														params={{ slug: cohort.slug }}
														className="block font-heading text-lg font-bold leading-snug text-ink hover:text-purple-brand"
													>
														{cohort.name}
													</Link>
													<div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
														<span className="inline-flex items-center gap-1">
															<BookOpen className="size-3.5 text-purple-brand" />
															{pluralize(included.length, "course")}
														</span>
														<span className="inline-flex items-center gap-1">
															<Layers className="size-3.5 text-purple-brand" />
															{pluralize(modCount, "module")} ·{" "}
															{pluralize(lesCount, "lesson")}
														</span>
													</div>
												</div>

												<div className="mt-5 border-t border-border-subtle pt-4">
													<Link
														to="/cohorts/$slug"
														params={{ slug: cohort.slug }}
														className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#160b24] px-4 text-xs font-semibold text-white transition-colors hover:bg-purple-brand"
													>
														<span>Explore Cohort</span>
														<ArrowRight className="size-3.5" />
													</Link>
												</div>
											</div>
										</article>
									);
								})}
							</div>
						</div>
					</div>
				) : (
					/* ================= ENROLLED WORKSPACE (1+ PAID COHORTS) ================= */
					<>
						{/* Compact 3-Metric Overview */}
						<div className="grid grid-cols-3 gap-2.5 sm:gap-4">
							<div className="rounded-2xl border border-border-subtle bg-canvas p-3.5 sm:p-5">
								<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:text-[11px]">
									Cohorts
								</p>
								<p className="mt-1 font-heading text-2xl font-bold text-ink sm:text-3xl">
									{enrolledCohorts.length}
									<span className="ml-1.5 hidden text-xs font-normal text-ink-muted sm:inline">
										enrolled
									</span>
								</p>
							</div>
							<div className="rounded-2xl border border-border-subtle bg-canvas p-3.5 sm:p-5">
								<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:text-[11px]">
									Lessons
								</p>
								<p className="mt-1 font-heading text-2xl font-bold text-purple-deep sm:text-3xl">
									{totalCompletedAcrossAll}
									<span className="ml-1 text-xs font-normal text-ink-muted">
										/ {totalLessonsAcrossAll}
									</span>
								</p>
							</div>
							<div className="rounded-2xl border border-border-subtle bg-canvas p-3.5 sm:p-5">
								<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:text-[11px]">
									Certificates
								</p>
								<p className="mt-1 font-heading text-2xl font-bold text-ink sm:text-3xl">
									{earnedCertificates.length}
								</p>
							</div>
						</div>

						{/* Continue Learning Hero Card */}
						{resumeTarget && (
							<section className="overflow-hidden rounded-3xl border border-border-subtle bg-[#160b24] text-white shadow-xl">
								<div className="grid lg:grid-cols-12">
									<div className="relative aspect-16/10 bg-black/40 lg:col-span-5 lg:aspect-auto">
										<img
											src={resumeTarget.course.image}
											alt={resumeTarget.course.title}
											className="h-full w-full object-cover opacity-90"
										/>
									</div>

									<div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
										<div className="space-y-3">
											<div className="flex flex-wrap items-center gap-2 text-xs">
												<span className="rounded-full bg-pink-brand px-3 py-0.5 font-semibold text-[#160b24]">
													Continue Learning
												</span>
												<span className="text-white/70">
													{resumeTarget.cohortName}
												</span>
											</div>

											<h2 className="font-heading text-2xl font-bold leading-snug text-white sm:text-3xl">
												{resumeTarget.course.title}
											</h2>
											<p className="text-sm text-white/75">
												Up next:{" "}
												<strong className="text-white">
													{resumeTarget.nextLessonTitle}
												</strong>
											</p>

											<div className="space-y-1.5 pt-2">
												<div className="flex items-center justify-between text-xs">
													<span className="font-semibold text-pink-brand">
														{resumeTarget.progressPct}% Complete
													</span>
													<span className="font-mono text-white/60">
														{resumeTarget.completedCount} /{" "}
														{resumeTarget.totalLessons} lessons
													</span>
												</div>
												<div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
													<div
														className="h-full rounded-full bg-pink-brand transition-all"
														style={{ width: `${resumeTarget.progressPct}%` }}
													/>
												</div>
											</div>
										</div>

										<div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
											<span className="inline-flex items-center gap-1.5 text-xs text-white/70">
												<Clock className="size-4 text-pink-brand" />
												{formatRuntime(resumeTarget.course.modules)} ·
												Auto-resume
											</span>
											<Link
												to="/learn/$slug"
												params={{ slug: resumeTarget.course.slug }}
												search={
													resumeTarget.lastLessonId
														? ({ lesson: resumeTarget.lastLessonId } as Record<
																string,
																string
															>)
														: ({} as Record<string, string>)
												}
												className="inline-flex min-h-11 items-center gap-2 rounded-full bg-canvas px-6 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
											>
												<Play className="size-4 fill-current" />
												<span>
													{resumeTarget.completedCount > 0
														? "Resume Lesson"
														: "Start Learning"}
												</span>
											</Link>
										</div>
									</div>
								</div>
							</section>
						)}

						{/* Main Grid: My Cohorts (Grouped Cohort -> Courses) + Certificates & Schedule Rail */}
						<div className="grid gap-8 lg:grid-cols-12">
							<div className="space-y-6 lg:col-span-8">
								<h2 className="font-heading text-xl font-bold text-ink">
									My Cohorts ({enrolledCohorts.length})
								</h2>

								{enrolledCohorts.map((entry) => (
									<div
										key={entry.cohort.slug}
										className="overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-xs"
									>
										{/* Cohort Container Header */}
										<div className="flex flex-col justify-between gap-3 border-b border-border-subtle bg-editorial/50 p-5 sm:flex-row sm:items-center">
											<div>
												<div className="flex flex-wrap items-center gap-2">
													<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
														<CheckCircle2 className="size-3" />
														Enrolled
													</span>
													<span className="text-xs text-ink-muted">
														{entry.cohort.startDate} – {entry.cohort.endDate} ·{" "}
														{entry.cohort.deliveryMode}
													</span>
												</div>
												<Link
													to="/cohorts/$slug"
													params={{ slug: entry.cohort.slug }}
													className="mt-1 block font-heading text-lg font-bold text-ink hover:text-purple-brand"
												>
													{entry.cohort.name}
												</Link>
											</div>

											<div className="shrink-0 sm:text-right">
												<p className="font-mono text-sm font-bold text-purple-deep">
													{entry.progressPct}% Complete
												</p>
												<p className="text-xs text-ink-muted">
													{entry.completedLessons}/{entry.totalLessons} lessons
												</p>
											</div>
										</div>

										{/* Courses Inside This Cohort */}
										<div className="divide-y divide-border-subtle">
											{entry.courses.map((item) => (
												<div
													key={item.course.slug}
													className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
												>
													<div className="flex items-start gap-4">
														<img
															src={item.course.image}
															alt={item.course.title}
															className="hidden h-16 w-24 shrink-0 rounded-xl object-cover sm:block"
														/>
														<div className="min-w-0 space-y-1">
															<h3 className="font-heading text-base font-bold text-ink">
																{item.course.title}
															</h3>
															<p className="text-xs text-ink-muted">
																{pluralize(
																	item.course.modules.length,
																	"module",
																)}{" "}
																· {pluralize(item.totalLessons, "lesson")} ·{" "}
																{formatRuntime(item.course.modules)}
															</p>
															<div className="flex items-center gap-2 pt-1">
																<div className="h-1.5 w-32 overflow-hidden rounded-full bg-editorial">
																	<div
																		className="h-full rounded-full bg-purple-deep transition-all"
																		style={{ width: `${item.progressPct}%` }}
																	/>
																</div>
																<span className="font-mono text-[11px] font-semibold text-purple-brand">
																	{item.progressPct}%
																</span>
															</div>
														</div>
													</div>

													<Link
														to="/learn/$slug"
														params={{ slug: item.course.slug }}
														search={
															item.lastLessonId
																? ({ lesson: item.lastLessonId } as Record<
																		string,
																		string
																	>)
																: ({} as Record<string, string>)
														}
														className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#160b24] px-5 text-xs font-semibold text-white transition-colors hover:bg-purple-brand"
													>
														<Play className="size-3.5 fill-current" />
														<span>
															{item.completedCount > 0
																? "Resume"
																: "Start Course"}
														</span>
													</Link>
												</div>
											))}
										</div>
									</div>
								))}
							</div>

							{/* Right Rail: Certificates & Cohort Schedule */}
							<aside className="space-y-6 lg:col-span-4">
								{/* Certificates Card */}
								<div className="rounded-2xl border border-border-subtle bg-canvas p-5">
									<div className="flex items-center gap-2">
										<Award className="size-4 text-purple-brand" />
										<h3 className="font-heading text-base font-bold text-ink">
											Verified Certificates
										</h3>
									</div>

									{earnedCertificates.length === 0 ? (
										<p className="mt-3 text-xs leading-relaxed text-ink-secondary">
											Complete at least 80% of any enrolled course to unlock
											your verified Nachee Events PDF certificate automatically.
										</p>
									) : (
										<ul className="mt-4 space-y-3">
											{earnedCertificates.map((cert) => (
												<li
													key={cert.code}
													className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5"
												>
													<p className="text-xs font-bold text-ink">
														{cert.courseTitle}
													</p>
													<p className="mt-0.5 text-[11px] text-ink-muted">
														{cert.cohortName}
													</p>
													<p className="mt-1.5 font-mono text-[11px] font-semibold text-emerald-800">
														Code: {cert.code}
													</p>
												</li>
											))}
										</ul>
									)}
								</div>

								{/* Cohort Dates & Milestones */}
								<div className="rounded-2xl border border-border-subtle bg-canvas p-5">
									<div className="flex items-center gap-2">
										<Calendar className="size-4 text-purple-brand" />
										<h3 className="font-heading text-base font-bold text-ink">
											Cohort Schedule
										</h3>
									</div>
									<ul className="mt-4 space-y-3">
										{enrolledCohorts.map((entry) => (
											<li
												key={entry.cohort.slug}
												className="rounded-xl border border-border-subtle bg-editorial/40 p-3.5"
											>
												<p className="text-xs font-bold text-ink">
													{entry.cohort.name}
												</p>
												<p className="mt-1 font-mono text-[11px] text-ink-muted">
													{entry.cohort.startDate} → {entry.cohort.endDate}
												</p>
											</li>
										))}
									</ul>
								</div>
							</aside>
						</div>
					</>
				)}
			</div>
		</div>
	);
}

export const Route = createFileRoute("/dashboard")({
	component: LearnerDashboardPage,
});
