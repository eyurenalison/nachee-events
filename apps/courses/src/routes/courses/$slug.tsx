import { Reveal } from "@nachee/ui";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowRight,
	Award,
	Check,
	CheckCircle2,
	ChevronRight,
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
	type CatalogLesson,
	countLessons,
	formatRuntime,
	pluralize,
} from "../../data/catalog";

function CourseDetailPage() {
	const { slug } = Route.useParams();
	const navigate = useNavigate();
	const { learner } = useLearnerAuthStore();
	const { cohorts, courses } = useCoursesCatalog();
	const isEnrolledInCohort = useEnrollmentStore((s) => s.isEnrolledInCohort);
	const getCourseProgress = useEnrollmentStore((s) => s.getCourseProgress);
	const hydrateEnrollments = useEnrollmentStore((s) => s.hydrateEnrollments);

	const [previewLesson, setPreviewLesson] = useState<CatalogLesson | null>(
		null,
	);

	useEffect(() => {
		if (learner?.id) {
			void hydrateEnrollments(learner.id);
		}
	}, [learner?.id, hydrateEnrollments]);

	const course = courses.find((c) => c.slug === slug);

	if (!course) {
		return (
			<div className="mx-auto max-w-3xl px-4 py-20 text-center">
				<h1 className="font-heading text-2xl font-bold text-ink">
					Course Not Found
				</h1>
				<p className="mt-2 text-sm text-ink-secondary">
					Browse our active cohorts to find this course.
				</p>
				<Link
					to="/courses"
					className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white"
				>
					Browse Cohorts
				</Link>
			</div>
		);
	}

	const parentCohort = cohorts.find((ch) => ch.slug === course.cohortSlug);
	const enrolled = parentCohort
		? isEnrolledInCohort(learner?.id, parentCohort.slug)
		: false;
	const totalLessons = countLessons(course.modules);
	const progress = getCourseProgress(learner?.id, course.slug);
	const progressPct =
		totalLessons > 0
			? Math.round((progress.completedLessonIds.length / totalLessons) * 100)
			: 0;

	function handlePrimaryAction() {
		if (!course) return;
		if (enrolled) {
			void navigate({
				to: "/learn/$slug",
				params: { slug: course.slug },
			});
			return;
		}
		const targetCohortSlug = parentCohort?.slug ?? course.cohortSlug;
		if (!learner) {
			void navigate({
				to: "/login",
				search: { redirect: `/cohorts/${targetCohortSlug}` } as Record<
					string,
					string
				>,
			});
			return;
		}
		void navigate({
			to: "/checkout/$slug",
			params: { slug: targetCohortSlug },
		});
	}

	return (
		<div className="bg-canvas pb-24 text-ink md:pb-0">
			<section className="bg-[#160b24] px-4 py-10 text-white sm:px-6 lg:px-8 lg:py-16">
				<div className="mx-auto max-w-7xl">
					{/* Clean 3-Step Breadcrumb: Cohorts -> Parent Cohort -> This Course */}
					<nav
						aria-label="Breadcrumb"
						className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/65"
					>
						<Link to="/courses" className="hover:text-pink-brand">
							Cohorts
						</Link>
						<ChevronRight className="size-3.5 text-white/40" />
						{parentCohort && (
							<>
								<Link
									to="/cohorts/$slug"
									params={{ slug: parentCohort.slug }}
									className="text-pink-brand hover:underline"
								>
									{parentCohort.name}
								</Link>
								<ChevronRight className="size-3.5 text-white/40" />
							</>
						)}
						<span className="truncate text-white">{course.title}</span>
					</nav>

					<div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-start">
						<Reveal className="space-y-4 lg:col-span-7">
							<div className="flex flex-wrap items-center gap-2">
								<span className="rounded-full bg-pink-brand/20 px-3 py-1 font-mono text-xs font-semibold text-pink-brand">
									{course.track}
								</span>
								<span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/90">
									{course.level}
								</span>
								{enrolled && (
									<span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
										<CheckCircle2 className="size-3.5" />
										Enrolled
									</span>
								)}
							</div>

							<h1 className="font-heading text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
								{course.title}
							</h1>
							<p className="text-base font-medium text-white/85">
								{course.subtitle}
							</p>
							<p className="text-sm leading-relaxed text-white/75">
								{course.summary}
							</p>

							<div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-white/80">
								<span className="inline-flex items-center gap-1.5">
									<Layers className="size-4 text-pink-brand" />
									{pluralize(course.modules.length, "module")} ·{" "}
									{pluralize(totalLessons, "lesson")}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Clock className="size-4 text-pink-brand" />
									{formatRuntime(course.modules)}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Award className="size-4 text-pink-brand" />
									Verified Certificate
								</span>
							</div>
						</Reveal>

						{/* Sticky 3-State Enrollment / Access Card */}
						<div className="overflow-hidden rounded-2xl border border-white/15 bg-canvas text-ink shadow-2xl lg:sticky lg:top-24 lg:col-span-5">
							<img
								src={course.image}
								alt={course.title}
								className="aspect-16/9 w-full object-cover"
							/>
							<div className="space-y-4 p-6">
								{enrolled ? (
									<>
										<div className="flex items-center justify-between border-b border-border-subtle pb-4">
											<div>
												<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-700">
													<CheckCircle2 className="size-3.5" />
													Unlocked via Cohort
												</span>
												{parentCohort && (
													<p className="mt-1.5 text-xs text-ink-secondary">
														{parentCohort.name}
													</p>
												)}
											</div>
											<span className="font-mono text-lg font-bold text-purple-deep">
												{progressPct}%
											</span>
										</div>

										<button
											type="button"
											onClick={handlePrimaryAction}
											className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
										>
											<Play className="size-4 fill-current" />
											<span>
												{progress.completedLessonIds.length > 0
													? "Continue Learning"
													: "Start Course"}
											</span>
										</button>
									</>
								) : (
									<>
										{parentCohort && (
											<div className="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-4">
												<div>
													<p className="text-xs font-semibold text-purple-brand">
														Part of {parentCohort.name}
													</p>
													<p className="mt-1 font-mono text-2xl font-bold text-purple-deep">
														{parentCohort.feeFormatted}
													</p>
												</div>
												<span className="rounded-full bg-[#f3eff8] px-3 py-1 font-mono text-[11px] font-semibold text-purple-deep">
													{parentCohort.durationLabel}
												</span>
											</div>
										)}

										<button
											type="button"
											onClick={handlePrimaryAction}
											className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
										>
											<span>
												{learner && parentCohort
													? `Enroll in Cohort — ${parentCohort.feeFormatted}`
													: "Enroll in Cohort"}
											</span>
											<ArrowRight className="size-4" />
										</button>

										<p className="text-center text-xs text-ink-muted">
											{learner
												? "Unlocks this course and all other courses in the cohort"
												: "Sign in or create an account at the next step to enroll"}
										</p>
									</>
								)}
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Learning Outcomes + Full Modules & Lessons Breakdown */}
			<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
				<div className="grid gap-10 lg:grid-cols-12">
					<div className="space-y-6 lg:col-span-5">
						<div className="rounded-2xl border border-border-subtle bg-canvas p-6">
							<h2 className="font-heading text-xl font-bold text-ink">
								What You Will Master
							</h2>
							<ul className="mt-4 space-y-3">
								{course.learningOutcomes.map((item) => (
									<li
										key={item}
										className="flex items-start gap-2.5 text-sm text-ink-secondary"
									>
										<Check className="mt-0.5 size-4 shrink-0 text-purple-brand" />
										<span>{item}</span>
									</li>
								))}
							</ul>
						</div>

						<div className="rounded-2xl border border-border-subtle bg-subtle/50 p-6">
							<p className="text-xs font-semibold uppercase tracking-wider text-purple-brand">
								Instructor
							</p>
							<p className="mt-1 font-heading text-lg font-bold text-ink">
								{course.instructorName}
							</p>
							<p className="text-xs text-ink-muted">{course.instructorRole}</p>
						</div>
					</div>

					<div className="space-y-4 lg:col-span-7">
						<div>
							<p className="text-xs font-semibold uppercase tracking-wider text-purple-brand">
								Course Syllabus
							</p>
							<h2 className="mt-1 font-heading text-2xl font-bold text-ink">
								Modules &amp; Lessons
							</h2>
						</div>

						<div className="space-y-4">
							{course.modules.map((mod, idx) => (
								<div
									key={mod.id}
									className="overflow-hidden rounded-2xl border border-border-subtle bg-canvas"
								>
									<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-subtle/50 px-5 py-3.5">
										<div>
											<h3 className="font-semibold text-ink">{mod.title}</h3>
											<p className="mt-0.5 text-xs text-ink-secondary">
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
											const isDone = progress.completedLessonIds.includes(
												lesson.id,
											);

											return (
												<li
													key={lesson.id}
													className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
												>
													<div className="flex min-w-0 flex-1 items-center gap-3">
														{isDone ? (
															<CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
														) : (
															<Icon className="size-4 shrink-0 text-purple-brand" />
														)}
														<span className="truncate font-medium text-ink">
															{idx + 1}.{lIdx + 1} {lesson.title}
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
																onClick={() => setPreviewLesson(lesson)}
																className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full bg-blush px-3 text-xs font-semibold text-purple-deep transition-colors hover:bg-purple-deep hover:text-white"
															>
																<Play className="size-3 fill-current" />
																<span>Free Preview</span>
															</button>
														) : (
															<Lock
																className="size-3.5 shrink-0 text-ink-muted"
																aria-label="Requires cohort enrollment"
															/>
														)}
													</div>
												</li>
											);
										})}
									</ul>
								</div>
							))}
						</div>
					</div>
				</div>
			</section>

			<PreviewVideoModal
				open={Boolean(previewLesson)}
				lesson={previewLesson}
				courseTitle={course.title}
				cohortName={parentCohort?.name ?? "Nachee Cohort"}
				posterUrl={course.image}
				isEnrolled={enrolled}
				feeFormatted={parentCohort?.feeFormatted ?? ""}
				onClose={() => setPreviewLesson(null)}
				onPrimaryAction={handlePrimaryAction}
			/>
		</div>
	);
}

export const Route = createFileRoute("/courses/$slug")({
	component: CourseDetailPage,
});
