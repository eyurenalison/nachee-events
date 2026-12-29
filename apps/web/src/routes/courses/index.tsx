import { Breadcrumbs, SplitCtaContent, WordBoxHeading } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Calendar, Clock, Layers } from "lucide-react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import {
	countCourseLessons,
	formatTotalCourseDuration,
	useCoursesStore,
} from "@/stores/courses-store";

function CoursesPublicPage() {
	const coursesAppUrl =
		import.meta.env.VITE_COURSES_WEB_URL ?? "http://localhost:5174";
	const { cohorts, courses } = useCoursesStore();

	const publishedCourses = courses.filter((c) => c.status === "published");

	return (
		<div className="bg-canvas text-ink">
			<section className="border-b border-border-subtle bg-editorial px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
				<div className="mx-auto max-w-[1440px]">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link
										to="/"
										className="hover:text-purple-brand hover:underline"
									>
										{label}
									</Link>
								),
							},
							{ label: "Courses" },
						]}
					/>

					<div className="mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
						<div className="max-w-3xl space-y-4">
							<p className="text-mono-meta text-purple-brand">
								Nachee Events • Cohort-Based Learning
							</p>
							<WordBoxHeading
								as="h1"
								words={["Cohort-Based", "Courses"]}
								className="text-display-section"
							/>
							<p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
								Structured online cohorts with pinned curricula, private HD
								lessons, and verified completion certificates on our dedicated
								learning platform.
							</p>
						</div>

						<div className="flex flex-wrap items-center gap-3 self-start lg:self-end">
							<a
								href={`${coursesAppUrl}/login`}
								target="_blank"
								rel="noreferrer"
								className="inline-flex min-h-11 items-center border border-border-subtle bg-canvas px-4 text-xs font-semibold uppercase tracking-wider text-ink hover:border-purple-deep hover:text-purple-deep"
							>
								Learner Sign In
							</a>
							<a
								href={coursesAppUrl}
								target="_blank"
								rel="noreferrer"
								className="group shrink-0"
							>
								<SplitCtaContent label="Open Learning Platform" tone="dark" />
							</a>
						</div>
					</div>
				</div>
			</section>

			{/* Live Published Cohorts & Courses Grid */}
			<section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
				{publishedCourses.length === 0 ? (
					<div className="border border-border-subtle bg-editorial/40 p-12 text-center">
						<BookOpen className="mx-auto size-8 text-ink-muted" />
						<p className="mt-3 text-base font-semibold text-ink">
							New cohorts are being prepared
						</p>
						<p className="mt-1 text-sm text-ink-secondary">
							Check back soon or reach out via Consult to join the waitlist.
						</p>
					</div>
				) : (
					<div className="grid gap-8 lg:grid-cols-2">
						{publishedCourses.map((course) => {
							const cohort = cohorts.find((ch) => ch.id === course.cohortId);
							return (
								<article
									key={course.id}
									className="group flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-canvas transition-colors hover:border-purple-brand/50"
								>
									<div>
										<div className="relative aspect-16/9 w-full overflow-hidden bg-editorial">
											<img
												src={course.thumbnailUrl}
												alt={course.title}
												loading="lazy"
												className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-104"
											/>
											<div className="absolute left-3 top-3 flex flex-wrap gap-2">
												<span className="rounded-full bg-purple-deep px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
													{cohort ? cohort.durationLabel : course.level}
												</span>
												<span className="rounded-full bg-canvas/95 px-3 py-1 text-[11px] font-semibold text-ink">
													{course.level}
												</span>
											</div>
										</div>

										<div className="p-6">
											{cohort && (
												<p className="text-mono-meta text-purple-brand">
													{cohort.name}
												</p>
											)}
											<Link
												to="/courses/$slug"
												params={{ slug: course.slug }}
												className="mt-1.5 block font-heading text-xl font-bold leading-snug text-ink hover:text-purple-deep"
											>
												{course.title}
											</Link>
											<p className="mt-1 text-xs text-ink-muted">
												Led by {course.instructorName} · {course.category}
											</p>
											<p className="mt-3 text-sm leading-relaxed text-ink-secondary">
												{course.summary}
											</p>

											<div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4 text-xs text-ink-secondary">
												<span className="inline-flex items-center gap-1.5 font-medium text-ink">
													<Layers className="size-3.5 text-purple-brand" />
													{course.modules.length} module
													{course.modules.length === 1 ? "" : "s"} ·{" "}
													{countCourseLessons(course.modules)} lesson
													{countCourseLessons(course.modules) === 1 ? "" : "s"}
												</span>
												<span className="inline-flex items-center gap-1 font-mono text-ink-muted">
													<Clock className="size-3.5" />
													{formatTotalCourseDuration(course.modules)}
												</span>
												{cohort && (
													<span className="inline-flex items-center gap-1 font-mono text-ink-muted">
														<Calendar className="size-3.5" />
														Starts {cohort.startDate}
													</span>
												)}
											</div>
										</div>
									</div>

									<div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle bg-editorial/40 px-6 py-4">
										<div>
											{cohort ? (
												<>
													<p className="font-mono text-base font-bold text-purple-deep">
														{formatMinorCurrency(
															cohort.priceMinor,
															cohort.currency,
														)}
													</p>
													<p className="text-[11px] text-ink-muted">
														{cohort.capacity === null
															? "Open enrollment"
															: `${Math.max(0, cohort.capacity - cohort.seatsReserved)} seats left`}
													</p>
												</>
											) : (
												<p className="text-xs font-semibold text-ink-muted">
													Upcoming Intake
												</p>
											)}
										</div>

										<div className="flex items-center gap-3">
											<Link
												to="/courses/$slug"
												params={{ slug: course.slug }}
												className="inline-flex min-h-10 items-center rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
											>
												View Curriculum
											</Link>
											<a
												href={
													cohort
														? `${coursesAppUrl}/cohorts/${cohort.slug}`
														: `${coursesAppUrl}/register`
												}
												target="_blank"
												rel="noreferrer"
												className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-purple-deep px-4 text-xs font-semibold text-white hover:bg-purple-brand"
											>
												<span>Enroll Now</span>
												<ArrowUpRight className="size-3.5" />
											</a>
										</div>
									</div>
								</article>
							);
						})}
					</div>
				)}
			</section>
		</div>
	);
}

export const Route = createFileRoute("/courses/")({
	component: CoursesPublicPage,
});
