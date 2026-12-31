import { Reveal, StaggerGroup, StaggerItem } from "@nachee/ui";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import {
	ArrowRight,
	BookOpen,
	Calendar,
	CheckCircle2,
	Layers,
	Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCoursesCatalog } from "@/lib/courses-catalog";
import { useEnrollmentStore } from "@/stores/enrollment-store";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import { countLessons, pluralize } from "../../data/catalog";

const TRACK_FILTERS = [
	"All cohorts",
	"Event Management",
	"Bespoke Baking",
	"Corporate & Galas",
] as const;

type TrackFilter = (typeof TRACK_FILTERS)[number];

function CoursesCatalogPage() {
	const { learner } = useLearnerAuthStore();
	const { cohorts, courses } = useCoursesCatalog();
	const isEnrolledInCohort = useEnrollmentStore((s) => s.isEnrolledInCohort);
	const hydrateEnrollments = useEnrollmentStore((s) => s.hydrateEnrollments);
	const searchStr = useRouterState({
		select: (state) => state.location.searchStr,
	});
	const urlQuery = new URLSearchParams(searchStr).get("q") ?? "";

	const [activeTrack, setActiveTrack] = useState<TrackFilter>("All cohorts");
	const [localQuery, setLocalQuery] = useState(urlQuery);

	useEffect(() => {
		setLocalQuery(urlQuery);
	}, [urlQuery]);

	useEffect(() => {
		if (learner?.id) {
			void hydrateEnrollments(learner.id);
		}
	}, [learner?.id, hydrateEnrollments]);

	const filteredCohorts = useMemo(() => {
		const q = localQuery.trim().toLowerCase();
		return cohorts.filter((cohort) => {
			if (activeTrack !== "All cohorts" && cohort.track !== activeTrack) {
				return false;
			}
			if (!q) return true;
			const includedCourses = courses.filter(
				(c) => c.cohortSlug === cohort.slug,
			);
			const courseMatch = includedCourses.some(
				(c) =>
					c.title.toLowerCase().includes(q) ||
					c.subtitle.toLowerCase().includes(q) ||
					c.modules.some(
						(m) =>
							m.title.toLowerCase().includes(q) ||
							m.lessons.some((l) => l.title.toLowerCase().includes(q)),
					),
			);
			return (
				cohort.name.toLowerCase().includes(q) ||
				cohort.track.toLowerCase().includes(q) ||
				cohort.description.toLowerCase().includes(q) ||
				courseMatch
			);
		});
	}, [cohorts, courses, activeTrack, localQuery]);

	return (
		<div>
			<section className="bg-[#160b24] px-4 py-10 text-white sm:px-6 lg:px-8 lg:py-14">
				<Reveal className="mx-auto max-w-7xl space-y-5">
					<div className="space-y-2">
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-pink-brand">
							Cohort Directory
						</p>
						<h1 className="font-heading text-3xl font-semibold tracking-tight text-white sm:text-5xl">
							Explore Open Cohorts
						</h1>
						<p className="max-w-2xl text-sm text-white/75 sm:text-base">
							Each cohort bundles structured courses, weekly modules, and
							private 720p HD lessons. Select a cohort to inspect every course
							inside and watch free previews.
						</p>
					</div>

					{/* Mobile Search Input + Single-Row Track Pills */}
					<div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
						<div className="relative md:hidden">
							<Search
								className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/50"
								aria-hidden="true"
							/>
							<input
								type="search"
								value={localQuery}
								onChange={(e) => setLocalQuery(e.target.value)}
								placeholder="Search cohorts, courses, or lessons..."
								aria-label="Search cohorts"
								className="h-11 w-full rounded-full border border-white/15 bg-white/10 pl-10 pr-4 text-sm text-white placeholder:text-white/50 focus:border-pink-brand focus:outline-none"
							/>
						</div>

						<div className="-mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
							{TRACK_FILTERS.map((track) => {
								const active = activeTrack === track;
								return (
									<button
										key={track}
										type="button"
										onClick={() => setActiveTrack(track)}
										className={`min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors ${
											active
												? "bg-pink-brand text-[#160b24]"
												: "border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white"
										}`}
									>
										{track}
									</button>
								);
							})}
						</div>
					</div>
				</Reveal>
			</section>

			<section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
				{filteredCohorts.length === 0 ? (
					<div className="rounded-2xl border border-border-subtle bg-canvas p-12 text-center">
						<Search className="mx-auto size-8 text-ink-muted" />
						<h2 className="font-heading mt-3 text-xl font-bold text-ink">
							No cohorts match "{localQuery}"
						</h2>
						<p className="mt-1 text-sm text-ink-secondary">
							Try a different keyword or reset the track filter to view all open
							cohorts.
						</p>
						<button
							type="button"
							onClick={() => {
								setLocalQuery("");
								setActiveTrack("All cohorts");
							}}
							className="mt-5 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white hover:bg-purple-brand"
						>
							Show All Cohorts
						</button>
					</div>
				) : (
					<StaggerGroup
						key={`${activeTrack}-${localQuery}`}
						className="grid gap-7 lg:grid-cols-3"
					>
						{filteredCohorts.map((cohort) => {
							const includedCourses = courses.filter(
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
							const enrolled = isEnrolledInCohort(learner?.id, cohort.slug);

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
											<div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
												<span className="rounded-full bg-[#160b24]/90 px-3 py-1 font-mono text-[11px] font-semibold text-white">
													{cohort.durationLabel}
												</span>
												{enrolled && (
													<span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
														<CheckCircle2 className="size-3" />
														Enrolled
													</span>
												)}
											</div>
										</Link>

										<div className="flex flex-1 flex-col justify-between p-6">
											<div className="space-y-3">
												<div className="flex items-center justify-between gap-2">
													<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
														<span className="size-1.5 rounded-full bg-pink-vivid" />
														{cohort.track}
													</span>
													<span className="font-mono text-base font-bold text-purple-deep">
														{cohort.feeFormatted}
													</span>
												</div>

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

												{/* Courses inside this Cohort preview pills */}
												<div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-ink-muted">
													<span className="inline-flex items-center gap-1 font-medium text-ink">
														<BookOpen className="size-3.5 text-purple-brand" />
														{pluralize(includedCourses.length, "course")}
													</span>
													<span className="inline-flex items-center gap-1">
														<Layers className="size-3.5 text-purple-brand" />
														{pluralize(totalModules, "module")} ·{" "}
														{pluralize(totalLessons, "lesson")}
													</span>
													<span className="inline-flex items-center gap-1">
														<Calendar className="size-3.5" />
														Starts {cohort.startDate}
													</span>
												</div>
											</div>

											<div className="mt-6 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
												<span className="text-xs text-ink-muted">
													{cohort.deliveryMode}
												</span>

												<Link
													to="/cohorts/$slug"
													params={{ slug: cohort.slug }}
													className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold transition-colors ${
														enrolled
															? "bg-emerald-700 text-white hover:bg-emerald-800"
															: "bg-[#160b24] text-white hover:bg-purple-brand"
													}`}
												>
													<span>
														{enrolled ? "Continue Learning" : "Explore Cohort"}
													</span>
													<ArrowRight className="size-3.5" />
												</Link>
											</div>
										</div>
									</article>
								</StaggerItem>
							);
						})}
					</StaggerGroup>
				)}
			</section>
		</div>
	);
}

export const Route = createFileRoute("/courses/")({
	component: CoursesCatalogPage,
});
