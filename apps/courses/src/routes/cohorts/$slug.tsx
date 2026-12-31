import { Reveal } from "@nachee/ui";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	BookOpen,
	Calendar,
	Check,
	CheckCircle2,
	ChevronDown,
	ClipboardList,
	Clock,
	FileText,
	Film,
	Layers,
	Lock,
	Play,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PreviewVideoModal } from "@/components/preview-video-modal";
import { useCoursesCatalog } from "@/lib/courses-catalog";
import { useEnrollmentStore } from "@/stores/enrollment-store";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import {
	type CatalogCourse,
	type CatalogLesson,
	countLessons,
	formatRuntime,
	pluralize,
} from "../../data/catalog";

function CohortDetailPage() {
	const { slug } = Route.useParams();
	const navigate = useNavigate();
	const { learner } = useLearnerAuthStore();
	const { cohorts, courses } = useCoursesCatalog();
	const isEnrolledInCohort = useEnrollmentStore((s) => s.isEnrolledInCohort);
	const getCourseProgress = useEnrollmentStore((s) => s.getCourseProgress);
	const hydrateEnrollments = useEnrollmentStore((s) => s.hydrateEnrollments);

	const cohort = cohorts.find((c) => c.slug === slug);
	const includedCourses = cohort
		? courses.filter((c) => c.cohortSlug === cohort.slug)
		: [];

	const [expandedCourseIds, setExpandedCourseIds] = useState<string[]>([]);
	const [previewTarget, setPreviewTarget] = useState<{
		lesson: CatalogLesson;
		course: CatalogCourse;
	} | null>(null);

	useEffect(() => {
		if (learner?.id) {
			void hydrateEnrollments(learner.id);
		}
	}, [learner?.id, hydrateEnrollments]);

	// Expand the first course by default so Modules & Lessons are immediately visible
	useEffect(() => {
		const first = includedCourses[0];
		if (first && expandedCourseIds.length === 0) {
			setExpandedCourseIds([first.id]);
		}
	}, [includedCourses, expandedCourseIds.length]);

	if (!cohort) {
		return (
			<div className="mx-auto max-w-3xl px-4 py-20 text-center">
				<h1 className="font-heading text-2xl font-bold text-ink">
					Cohort Not Found
				</h1>
				<p className="mt-2 text-sm text-ink-secondary">
					This cohort may have closed or moved. Browse our open cohorts below.
				</p>
				<Link
					to="/courses"
					className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white"
				>
					Browse All Cohorts
				</Link>
			</div>
		);
	}

	const enrolled = isEnrolledInCohort(learner?.id, cohort.slug);
	const totalModules = includedCourses.reduce(
		(s, c) => s + c.modules.length,
		0,
	);
	const totalLessons = includedCourses.reduce(
		(s, c) => s + countLessons(c.modules),
		0,
	);

	// Calculate overall cohort progress for enrolled learners
	const totalCompletedLessons = enrolled
		? includedCourses.reduce((sum, c) => {
				const prog = getCourseProgress(learner?.id, c.slug);
				return sum + prog.completedLessonIds.length;
			}, 0)
		: 0;
	const cohortProgressPct =
		enrolled && totalLessons > 0
			? Math.round((totalCompletedLessons / totalLessons) * 100)
			: 0;

	const firstCourse = includedCourses[0];

	function handlePrimaryAction() {
		if (!cohort) return;
		if (enrolled && firstCourse) {
			void navigate({
				to: "/learn/$slug",
				params: { slug: firstCourse.slug },
			});
			return;
		}
		if (!learner) {
			void navigate({
				to: "/login",
				search: { redirect: `/cohorts/${cohort.slug}` } as Record<
					string,
					string
				>,
			});
			return;
		}
		// Logged in, not yet paid -> go to Cohort Checkout
		void navigate({
			to: "/checkout/$slug",
			params: { slug: cohort.slug },
		});
	}

	function toggleCourseExpanded(courseId: string) {
		setExpandedCourseIds((prev) =>
			prev.includes(courseId)
				? prev.filter((id) => id !== courseId)
				: [...prev, courseId],
		);
	}

	return (
		<div className="bg-canvas pb-24 text-ink md:pb-0">
			{/* Hero Banner */}
			<section className="bg-[#160b24] px-4 py-10 text-white sm:px-6 lg:px-8 lg:py-16">
				<div className="mx-auto max-w-7xl">
					<Link
						to="/courses"
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-brand hover:underline"
					>
						<ArrowLeft className="size-3.5" />
						All Cohorts
					</Link>

					<div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-start">
						<Reveal className="space-y-4 lg:col-span-7">
							<div className="flex flex-wrap items-center gap-2">
								<span className="rounded-full bg-pink-brand/20 px-3 py-1 font-mono text-xs font-semibold text-pink-brand">
									{cohort.track}
								</span>
								<span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/90">
									{cohort.durationLabel} · {cohort.deliveryMode}
								</span>
								{enrolled && (
									<span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
										<CheckCircle2 className="size-3.5" />
										You are Enrolled
									</span>
								)}
							</div>

							<h1 className="font-heading text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
								{cohort.name}
							</h1>
							<p className="max-w-2xl text-base leading-relaxed text-white/80">
								{cohort.description}
							</p>

							<div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-white/80">
								<span className="inline-flex items-center gap-1.5">
									<BookOpen className="size-4 text-pink-brand" />
									{pluralize(includedCourses.length, "course")}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Layers className="size-4 text-pink-brand" />
									{pluralize(totalModules, "module")} ·{" "}
									{pluralize(totalLessons, "lesson")}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Calendar className="size-4 text-pink-brand" />
									{cohort.startDate} – {cohort.endDate}
								</span>
							</div>

							<ul className="space-y-2 pt-3">
								{cohort.highlights.map((item) => (
									<li
										key={item}
										className="flex items-center gap-2.5 text-sm text-white/85"
									>
										<Check className="size-4 shrink-0 text-pink-brand" />
										<span>{item}</span>
									</li>
								))}
							</ul>
						</Reveal>

						{/* Sticky 3-State Enrollment / Access Card */}
						<div className="overflow-hidden rounded-2xl border border-white/15 bg-canvas text-ink shadow-2xl lg:sticky lg:top-24 lg:col-span-5">
							<img
								src={cohort.image}
								alt={cohort.name}
								className="aspect-16/9 w-full object-cover"
							/>
							<div className="space-y-4 p-6">
								{enrolled ? (
									<>
										<div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-4">
											<div>
												<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-700">
													<CheckCircle2 className="size-3.5" />
													Active Enrollment
												</span>
												<p className="mt-2 text-xs text-ink-secondary">
													Full access to all{" "}
													{pluralize(includedCourses.length, "course")} in this
													cohort
												</p>
											</div>
											<span className="font-mono text-lg font-bold text-purple-deep">
												{cohortProgressPct}%
											</span>
										</div>

										<div className="space-y-1.5">
											<div className="flex items-center justify-between text-xs text-ink-muted">
												<span>Cohort Progress</span>
												<span className="font-mono">
													{totalCompletedLessons} / {totalLessons} lessons
												</span>
											</div>
											<div className="h-2 w-full overflow-hidden rounded-full bg-editorial">
												<div
													className="h-full rounded-full bg-emerald-600 transition-all"
													style={{ width: `${cohortProgressPct}%` }}
												/>
											</div>
										</div>

										<button
											type="button"
											onClick={handlePrimaryAction}
											className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
										>
											<Play className="size-4 fill-current" />
											<span>
												{totalCompletedLessons > 0
													? "Continue Learning"
													: "Start Learning"}
											</span>
										</button>
									</>
								) : (
									<>
										<div className="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-4">
											<div>
												<p className="font-mono text-2xl font-bold text-purple-deep">
													{cohort.feeFormatted}
												</p>
												<p className="mt-0.5 text-xs text-ink-muted">
													One-time cohort tuition · All{" "}
													{pluralize(includedCourses.length, "course")} included
												</p>
											</div>
											<span className="rounded-full bg-[#f3eff8] px-3 py-1 font-mono text-[11px] font-semibold text-purple-deep">
												{cohort.seatsLabel}
											</span>
										</div>

										<div className="grid grid-cols-2 gap-3 text-xs text-ink-secondary">
											<span className="inline-flex items-center gap-1.5">
												<Calendar className="size-4 text-purple-brand" />
												Starts {cohort.startDate}
											</span>
											<span className="inline-flex items-center gap-1.5">
												<Clock className="size-4 text-purple-brand" />
												{cohort.durationLabel}
											</span>
											<span className="inline-flex items-center gap-1.5">
												<BookOpen className="size-4 text-purple-brand" />
												{pluralize(includedCourses.length, "course")}
											</span>
											<span className="inline-flex items-center gap-1.5">
												<Layers className="size-4 text-purple-brand" />
												{pluralize(totalLessons, "lesson")}
											</span>
										</div>

										<div className="space-y-2.5 pt-2">
											<button
												type="button"
												onClick={handlePrimaryAction}
												className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
											>
												<span>
													{learner
														? `Enroll & Pay — ${cohort.feeFormatted}`
														: "Enroll Now"}
												</span>
												<ArrowRight className="size-4" />
											</button>
											<p className="text-center text-xs text-ink-muted">
												{learner
													? `Signed in as ${learner.email} · Instant access after payment`
													: "Sign in or create an account at the next step to enroll"}
											</p>
										</div>
									</>
								)}
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Cohort -> Courses -> Modules -> Lessons Interactive Accordion */}
			<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
				<div className="mb-8 space-y-1">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-brand">
						Cohort Curriculum
					</p>
					<h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
						Courses Included in This Cohort ({includedCourses.length})
					</h2>
					<p className="text-sm text-ink-secondary">
						Expand any course to inspect its modules and lessons, watch free
						previews, or open the full course syllabus.
					</p>
				</div>

				<div className="space-y-5">
					{includedCourses.map((course, courseIdx) => {
						const isExpanded = expandedCourseIds.includes(course.id);
						const courseLessonsCount = countLessons(course.modules);
						const courseProgress = getCourseProgress(learner?.id, course.slug);

						return (
							<article
								key={course.id}
								className="overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-xs"
							>
								{/* Course Accordion Header */}
								<div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
									<div className="flex items-start gap-4">
										<img
											src={course.image}
											alt={course.title}
											className="hidden h-20 w-28 shrink-0 rounded-xl object-cover sm:block"
										/>
										<div className="min-w-0 space-y-1">
											<div className="flex flex-wrap items-center gap-2">
												<span className="rounded-full bg-[#f3eff8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-purple-deep">
													Course 0{courseIdx + 1}
												</span>
												<span className="text-xs font-medium text-ink-muted">
													{course.level} · {course.instructorName}
												</span>
											</div>
											<Link
												to="/courses/$slug"
												params={{ slug: course.slug }}
												className="block font-heading text-lg font-bold text-ink hover:text-purple-brand sm:text-xl"
											>
												{course.title}
											</Link>
											<p className="line-clamp-2 text-sm text-ink-secondary">
												{course.summary}
											</p>
											<div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink-muted">
												<span className="inline-flex items-center gap-1 font-medium text-ink">
													<Layers className="size-3.5 text-purple-brand" />
													{pluralize(course.modules.length, "module")} ·{" "}
													{pluralize(courseLessonsCount, "lesson")}
												</span>
												<span className="inline-flex items-center gap-1">
													<Clock className="size-3.5" />
													{formatRuntime(course.modules)}
												</span>
												{enrolled && (
													<span className="font-mono font-semibold text-emerald-700">
														{courseProgress.completedLessonIds.length}/
														{courseLessonsCount} completed
													</span>
												)}
											</div>
										</div>
									</div>

									<div className="flex shrink-0 flex-wrap items-center gap-2">
										<Link
											to="/courses/$slug"
											params={{ slug: course.slug }}
											className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
										>
											<span>Full Syllabus</span>
											<ArrowRight className="size-3.5" />
										</Link>
										<button
											type="button"
											onClick={() => toggleCourseExpanded(course.id)}
											aria-expanded={isExpanded}
											className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-editorial px-4 text-xs font-semibold text-ink hover:bg-blush/60"
										>
											<span>
												{isExpanded ? "Hide Modules" : "Preview Modules"}
											</span>
											<ChevronDown
												className={`size-4 transition-transform ${
													isExpanded ? "rotate-180" : ""
												}`}
											/>
										</button>
									</div>
								</div>

								{/* Expanded Modules -> Lessons Tree */}
								{isExpanded && (
									<div className="space-y-4 border-t border-border-subtle bg-[#f5f3f8]/70 p-5 sm:p-6">
										{course.modules.map((mod, modIdx) => (
											<div
												key={mod.id}
												className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
											>
												<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-subtle/40 px-4 py-3">
													<div>
														<h3 className="text-sm font-bold text-ink">
															{mod.title}
														</h3>
														<p className="text-xs text-ink-secondary">
															{mod.description}
														</p>
													</div>
													<span className="rounded-full bg-[#f3eff8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-purple-deep">
														{mod.releaseLabel} ·{" "}
														{pluralize(mod.lessons.length, "lesson")}
													</span>
												</div>

												<ul className="divide-y divide-border-subtle/70">
													{mod.lessons.map((lesson, lIdx) => {
														const Icon =
															lesson.type === "video"
																? Film
																: lesson.type === "reading"
																	? FileText
																	: ClipboardList;
														const isDone =
															courseProgress.completedLessonIds.includes(
																lesson.id,
															);

														return (
															<li
																key={lesson.id}
																className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
															>
																<div className="flex min-w-0 flex-1 items-center gap-3">
																	{isDone ? (
																		<CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
																	) : (
																		<Icon className="size-4 shrink-0 text-purple-brand" />
																	)}
																	<span className="truncate font-medium text-ink">
																		{modIdx + 1}.{lIdx + 1} {lesson.title}
																	</span>
																</div>

																<div className="flex shrink-0 items-center gap-3">
																	<span className="font-mono text-xs text-ink-muted">
																		{lesson.durationMinutes}m
																	</span>

																	{enrolled ? (
																		<Link
																			to="/learn/$slug"
																			params={{ slug: course.slug }}
																			search={
																				{ lesson: lesson.id } as Record<
																					string,
																					string
																				>
																			}
																			className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#160b24] px-3 text-xs font-semibold text-white hover:bg-purple-brand"
																		>
																			<Play className="size-3 fill-current" />
																			<span>Watch</span>
																		</Link>
																	) : lesson.isFreePreview ? (
																		<button
																			type="button"
																			onClick={() =>
																				setPreviewTarget({ lesson, course })
																			}
																			className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full bg-blush px-3 text-xs font-semibold text-purple-deep transition-colors hover:bg-purple-deep hover:text-white"
																		>
																			<Play className="size-3 fill-current" />
																			<span>Free Preview</span>
																		</button>
																	) : (
																		<span
																			className="inline-flex items-center gap-1 text-xs text-ink-muted"
																			title="Enroll in this cohort to unlock"
																		>
																			<Lock className="size-3.5" />
																		</span>
																	)}
																</div>
															</li>
														);
													})}
												</ul>
											</div>
										))}
									</div>
								)}
							</article>
						);
					})}
				</div>
			</section>

			{/* Sticky Mobile Bottom Enroll / Continue Bar */}
			<div className="fixed inset-x-0 bottom-[62px] z-30 border-t border-border-subtle bg-canvas/95 px-4 py-3 backdrop-blur-md md:hidden">
				<div className="mx-auto flex max-w-md items-center justify-between gap-3">
					<div className="min-w-0">
						<p className="font-mono text-base font-bold text-purple-deep">
							{enrolled
								? `${cohortProgressPct}% Complete`
								: cohort.feeFormatted}
						</p>
						<p className="truncate text-[11px] text-ink-muted">
							{enrolled
								? "Active Enrollment"
								: `${pluralize(includedCourses.length, "course")} · ${cohort.durationLabel}`}
						</p>
					</div>
					<button
						type="button"
						onClick={handlePrimaryAction}
						className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white ${
							enrolled ? "bg-emerald-700" : "bg-[#160b24]"
						}`}
					>
						<span>{enrolled ? "Continue Learning" : "Enroll Now"}</span>
						<ArrowRight className="size-3.5" />
					</button>
				</div>
			</div>

			{/* Working Free Preview Video Modal */}
			<PreviewVideoModal
				open={Boolean(previewTarget)}
				lesson={previewTarget?.lesson ?? null}
				courseTitle={previewTarget?.course.title ?? ""}
				cohortName={cohort.name}
				posterUrl={previewTarget?.course.image ?? cohort.image}
				isEnrolled={enrolled}
				feeFormatted={cohort.feeFormatted}
				onClose={() => setPreviewTarget(null)}
				onPrimaryAction={handlePrimaryAction}
			/>
		</div>
	);
}

export const Route = createFileRoute("/cohorts/$slug")({
	component: CohortDetailPage,
});
