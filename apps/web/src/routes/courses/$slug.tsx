import { Breadcrumbs, SplitCtaContent } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowUpRight,
	Award,
	Calendar,
	Check,
	ClipboardList,
	Clock,
	FileText,
	Film,
	Layers,
	Users,
} from "lucide-react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import {
	countCourseLessons,
	formatTotalCourseDuration,
	useCoursesStore,
} from "@/stores/courses-store";

function CourseDetailPublicPage() {
	const { slug } = Route.useParams();
	const coursesAppUrl =
		import.meta.env.VITE_COURSES_WEB_URL ?? "http://localhost:5174";
	const { cohorts, courses } = useCoursesStore();

	const course = courses.find((c) => c.slug === slug);

	if (!course) {
		return (
			<div className="mx-auto max-w-3xl px-4 py-20 text-center">
				<h1 className="text-heading-card text-2xl text-ink">
					Course Not Found
				</h1>
				<p className="mt-2 text-sm text-ink-secondary">
					The course you are looking for may have moved or been archived.
				</p>
				<Link
					to="/courses"
					className="mt-6 inline-flex min-h-11 items-center rounded-full bg-purple-deep px-6 text-sm font-semibold text-white"
				>
					Back to All Courses
				</Link>
			</div>
		);
	}

	const cohort = cohorts.find((ch) => ch.id === course.cohortId);

	return (
		<div className="bg-canvas text-ink">
			{/* Editorial Header */}
			<section className="border-b border-border-subtle bg-editorial px-4 pb-12 pt-10 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-[1440px]">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link to="/" className="hover:text-purple-brand">
										{label}
									</Link>
								),
							},
							{
								label: "Courses",
								renderLink: (label) => (
									<Link to="/courses" className="hover:text-purple-brand">
										{label}
									</Link>
								),
							},
							{ label: course.title },
						]}
					/>

					<div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-center">
						<div className="space-y-4 lg:col-span-7">
							<div className="flex flex-wrap items-center gap-2">
								{cohort && (
									<span className="rounded-full bg-purple-deep px-3 py-1 font-mono text-xs font-semibold text-white">
										{cohort.name}
									</span>
								)}
								<span className="rounded-full bg-blush px-3 py-1 font-mono text-xs font-semibold text-purple-deep">
									{course.level} · v{course.versionNumber}
								</span>
							</div>

							<h1 className="font-heading text-3xl font-bold leading-tight text-ink sm:text-4xl lg:text-5xl">
								{course.title}
							</h1>
							{course.subtitle && (
								<p className="text-base font-medium text-ink-secondary sm:text-lg">
									{course.subtitle}
								</p>
							)}
							<p className="text-sm leading-relaxed text-ink-secondary">
								{course.summary}
							</p>

							<div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-medium text-ink-secondary">
								<span className="inline-flex items-center gap-1.5">
									<Layers className="size-4 text-purple-brand" />
									{course.modules.length} modules ·{" "}
									{countCourseLessons(course.modules)} lessons
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Clock className="size-4 text-purple-brand" />
									{formatTotalCourseDuration(course.modules)} total runtime
								</span>
								{course.certificateEnabled && (
									<span className="inline-flex items-center gap-1.5">
										<Award className="size-4 text-purple-brand" />
										Verified Certificate
									</span>
								)}
							</div>
						</div>

						<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas lg:col-span-5">
							<img
								src={course.thumbnailUrl}
								alt={course.title}
								className="aspect-16/9 w-full object-cover"
							/>
							<div className="space-y-4 p-6">
								{cohort && (
									<div className="flex items-baseline justify-between gap-4 border-b border-border-subtle pb-4">
										<div>
											<p className="font-mono text-2xl font-bold text-purple-deep">
												{formatMinorCurrency(
													cohort.priceMinor,
													cohort.currency,
												)}
											</p>
											<p className="mt-0.5 text-xs text-ink-muted">
												{cohort.durationLabel} · {cohort.deliveryMode}
											</p>
										</div>
										<div className="text-right text-xs text-ink-secondary">
											<p className="inline-flex items-center gap-1">
												<Calendar className="size-3.5 text-purple-brand" />
												Starts {cohort.startDate}
											</p>
											<p className="mt-0.5 inline-flex items-center gap-1 text-ink-muted">
												<Users className="size-3.5" />
												{cohort.capacity === null
													? "Unlimited seats"
													: `${Math.max(0, cohort.capacity - cohort.seatsReserved)} seats left`}
											</p>
										</div>
									</div>
								)}

								<div className="flex flex-col gap-2.5">
									<a
										href={`${coursesAppUrl}/register`}
										target="_blank"
										rel="noreferrer"
										className="group w-full"
									>
										<SplitCtaContent
											label="Enroll on Learning Platform"
											tone="dark"
											className="w-full justify-between"
										/>
									</a>
									<div className="flex items-center justify-between pt-1 text-xs">
										<a
											href={`${coursesAppUrl}/login`}
											target="_blank"
											rel="noreferrer"
											className="inline-flex items-center gap-1 font-semibold text-purple-brand hover:underline"
										>
											Already enrolled? Sign In
											<ArrowUpRight className="size-3.5" />
										</a>
										<Link
											to="/consult"
											className="font-medium text-ink-muted hover:text-ink"
										>
											Ask a Question
										</Link>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Learning Outcomes & Full Curriculum Breakdown */}
			<section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
				<div className="grid gap-10 lg:grid-cols-12">
					{/* Learning Outcomes & Instructor */}
					<div className="space-y-6 lg:col-span-5">
						{course.learningOutcomes.length > 0 && (
							<div className="rounded-xl border border-border-subtle bg-canvas p-6">
								<h2 className="font-heading text-xl font-bold text-ink">
									What You Will Master
								</h2>
								<ul className="mt-4 space-y-3">
									{course.learningOutcomes.map((outcome) => (
										<li
											key={outcome}
											className="flex items-start gap-2.5 text-sm text-ink-secondary"
										>
											<Check className="mt-0.5 size-4 shrink-0 text-purple-brand" />
											<span>{outcome}</span>
										</li>
									))}
								</ul>
							</div>
						)}

						<div className="rounded-xl border border-border-subtle bg-editorial/40 p-6">
							<p className="text-mono-meta text-purple-brand">Instructor</p>
							<p className="mt-1 font-heading text-lg font-bold text-ink">
								{course.instructorName}
							</p>
							<p className="text-xs text-ink-muted">{course.instructorRole}</p>
						</div>
					</div>

					{/* Modules & Lessons Outline */}
					<div className="space-y-4 lg:col-span-7">
						<div>
							<p className="text-mono-meta text-purple-brand">
								Pinned Curriculum (v{course.versionNumber})
							</p>
							<h2 className="mt-1 font-heading text-2xl font-bold text-ink">
								Modules &amp; Lessons
							</h2>
						</div>

						<div className="space-y-4">
							{course.modules.map((mod, idx) => (
								<div
									key={mod.id}
									className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
								>
									<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-editorial/50 px-5 py-3.5">
										<div>
											<h3 className="font-semibold text-ink">{mod.title}</h3>
											{mod.description && (
												<p className="mt-0.5 text-xs text-ink-secondary">
													{mod.description}
												</p>
											)}
										</div>
										<span className="rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold text-purple-deep">
											{mod.releaseLabel} · {mod.lessons.length} lessons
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
														{lesson.isFreePreview && (
															<span className="shrink-0 rounded-full bg-blush px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-purple-deep">
																Free Preview
															</span>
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
	component: CourseDetailPublicPage,
});
