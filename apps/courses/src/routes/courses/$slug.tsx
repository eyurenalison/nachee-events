import { Reveal } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	Award,
	Check,
	ClipboardList,
	Clock,
	FileText,
	Film,
	Layers,
	Lock,
} from "lucide-react";
import {
	CATALOG_COHORTS,
	CATALOG_COURSES,
	countLessons,
	formatRuntime,
	pluralize,
} from "../../data/catalog";

function CourseDetailPage() {
	const { slug } = Route.useParams();
	const course = CATALOG_COURSES.find((c) => c.slug === slug);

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

	const parentCohort = CATALOG_COHORTS.find(
		(ch) => ch.slug === course.cohortSlug,
	);

	return (
		<div className="bg-canvas text-ink">
			<section className="bg-[#160b24] px-4 py-12 text-white sm:px-6 lg:px-8 lg:py-16">
				<div className="mx-auto max-w-7xl">
					<div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-pink-brand">
						{parentCohort ? (
							<Link
								to="/cohorts/$slug"
								params={{ slug: parentCohort.slug }}
								className="inline-flex items-center gap-1.5 hover:underline"
							>
								<ArrowLeft className="size-3.5" />
								Back to {parentCohort.name}
							</Link>
						) : (
							<Link
								to="/courses"
								className="inline-flex items-center gap-1.5 hover:underline"
							>
								<ArrowLeft className="size-3.5" />
								All Cohorts &amp; Courses
							</Link>
						)}
					</div>

					<div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-center">
						<Reveal className="space-y-4 lg:col-span-7">
							<div className="flex flex-wrap items-center gap-2">
								<span className="rounded-full bg-pink-brand/20 px-3 py-1 font-mono text-xs font-semibold text-pink-brand">
									{course.track}
								</span>
								<span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/90">
									{course.level}
								</span>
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
									{pluralize(countLessons(course.modules), "lesson")}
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

						<div className="overflow-hidden rounded-2xl border border-white/15 bg-canvas text-ink shadow-2xl lg:col-span-5">
							<img
								src={course.image}
								alt={course.title}
								className="aspect-16/9 w-full object-cover"
							/>
							<div className="space-y-4 p-6">
								{parentCohort && (
									<div className="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-4">
										<div>
											<p className="text-xs font-semibold text-purple-brand">
												Included in {parentCohort.name}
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

								<Link
									to="/register"
									className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
								>
									<span>Register &amp; Enroll in Cohort</span>
									<ArrowRight className="size-4" />
								</Link>

								<p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
									<Lock className="size-3.5" />
									Enrolled learners:{" "}
									<Link
										to="/login"
										className="font-semibold text-purple-brand hover:underline"
									>
										Sign in to watch lessons
									</Link>
								</p>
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
								Course Curriculum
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
											return (
												<li
													key={lesson.id}
													className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
												>
													<div className="flex min-w-0 items-center gap-3">
														<Icon className="size-4 shrink-0 text-purple-brand" />
														<span className="truncate font-medium text-ink">
															{idx + 1}.{lIdx + 1} {lesson.title}
														</span>
														{lesson.isFreePreview ? (
															<span className="shrink-0 rounded-full bg-[#f3eff8] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-purple-deep">
																Preview
															</span>
														) : (
															<Lock
																className="size-3.5 shrink-0 text-ink-muted"
																aria-label="Requires enrollment"
															/>
														)}
													</div>
													<span className="shrink-0 font-mono text-xs text-ink-muted">
														{lesson.durationMinutes}m
													</span>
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
		</div>
	);
}

export const Route = createFileRoute("/courses/$slug")({
	component: CourseDetailPage,
});
