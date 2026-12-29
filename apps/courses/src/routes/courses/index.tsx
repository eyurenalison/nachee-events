import { Reveal, StaggerGroup, StaggerItem } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Calendar, Clock, Layers, Users } from "lucide-react";
import {
	CATALOG_COHORTS,
	CATALOG_COURSES,
	countLessons,
	formatRuntime,
	pluralize,
} from "../../data/catalog";

function CoursesCatalogPage() {
	return (
		<div>
			<section className="bg-[#160b24] px-4 py-12 text-white sm:px-6 lg:px-8 lg:py-16">
				<Reveal className="mx-auto max-w-7xl space-y-3">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-pink-brand">
						Cohorts &amp; Courses
					</p>
					<h1 className="font-heading text-3xl font-semibold tracking-tight text-white sm:text-5xl">
						Active Cohorts &amp; Curricula
					</h1>
					<p className="max-w-2xl text-base text-white/75">
						Explore each cohort to view its schedule, included courses, modules,
						and enrollment details. Verified learners unlock private HD video
						lessons upon enrollment.
					</p>
				</Reveal>
			</section>

			<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
				<StaggerGroup className="grid gap-8 lg:grid-cols-3">
					{CATALOG_COHORTS.map((cohort) => {
						const includedCourses = CATALOG_COURSES.filter(
							(c) => c.cohortSlug === cohort.slug,
						);
						const totalModules = includedCourses.reduce(
							(sum, c) => sum + c.modules.length,
							0,
						);
						const totalLessons = includedCourses.reduce(
							(sum, c) => sum + countLessons(c.modules),
							0,
						);
						const primaryCourse = includedCourses[0];

						return (
							<StaggerItem key={cohort.slug} className="flex">
								<article className="group flex w-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-canvas transition-all duration-200 hover:-translate-y-1 hover:border-purple-brand/40 hover:shadow-lg">
									<Link
										to="/cohorts/$slug"
										params={{ slug: cohort.slug }}
										className="relative aspect-16/10 w-full overflow-hidden bg-subtle"
									>
										<img
											src={cohort.image}
											alt={cohort.name}
											loading="lazy"
											className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
										/>
										<span className="absolute left-3 top-3 rounded-full bg-[#160b24]/90 px-3 py-1 font-mono text-[11px] font-semibold text-white">
											{cohort.durationLabel} · {cohort.seatsLabel}
										</span>
									</Link>

									<div className="flex flex-1 flex-col justify-between p-6">
										<div className="space-y-3">
											<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
												<span className="size-1.5 rounded-full bg-pink-vivid" />
												{cohort.track}
											</span>

											<Link
												to="/cohorts/$slug"
												params={{ slug: cohort.slug }}
												className="block font-heading text-xl font-semibold leading-snug text-ink hover:text-purple-brand"
											>
												{cohort.name}
											</Link>

											<p className="line-clamp-2 text-sm leading-relaxed text-ink-secondary">
												{cohort.description}
											</p>

											<div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-ink-muted">
												<span className="inline-flex items-center gap-1">
													<Layers className="size-3.5 text-purple-brand" />
													{pluralize(totalModules, "module")} ·{" "}
													{pluralize(totalLessons, "lesson")}
												</span>
												{primaryCourse && (
													<span className="inline-flex items-center gap-1">
														<Clock className="size-3.5" />
														{formatRuntime(primaryCourse.modules)}
													</span>
												)}
												<span className="inline-flex items-center gap-1">
													<Calendar className="size-3.5" />
													Starts {cohort.startDate}
												</span>
											</div>
										</div>

										<div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
											<div>
												<p className="font-mono text-lg font-bold text-purple-deep">
													{cohort.feeFormatted}
												</p>
												<p className="inline-flex items-center gap-1 text-xs text-ink-muted">
													<Users className="size-3" />
													{cohort.seatsLabel}
												</p>
											</div>

											<div className="flex items-center gap-2">
												<Link
													to="/cohorts/$slug"
													params={{ slug: cohort.slug }}
													className="inline-flex min-h-10 items-center rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
												>
													View Cohort
												</Link>
												<Link
													to="/register"
													className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#160b24] px-4 text-xs font-semibold text-white transition-colors hover:bg-purple-brand"
												>
													<span>Enroll</span>
													<ArrowRight className="size-3.5" />
												</Link>
											</div>
										</div>
									</div>
								</article>
							</StaggerItem>
						);
					})}
				</StaggerGroup>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/courses/")({
	component: CoursesCatalogPage,
});
