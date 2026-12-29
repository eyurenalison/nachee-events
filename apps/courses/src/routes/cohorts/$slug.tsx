import { Reveal } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	BookOpen,
	Calendar,
	Check,
	Clock,
	Layers,
	Lock,
	Users,
} from "lucide-react";
import {
	CATALOG_COHORTS,
	CATALOG_COURSES,
	countLessons,
	formatRuntime,
	pluralize,
} from "../../data/catalog";

function CohortDetailPage() {
	const { slug } = Route.useParams();
	const cohort = CATALOG_COHORTS.find((c) => c.slug === slug);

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

	const includedCourses = CATALOG_COURSES.filter(
		(c) => c.cohortSlug === cohort.slug,
	);

	return (
		<div className="bg-canvas text-ink">
			{/* Hero Banner */}
			<section className="bg-[#160b24] px-4 py-12 text-white sm:px-6 lg:px-8 lg:py-16">
				<div className="mx-auto max-w-7xl">
					<Link
						to="/courses"
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-brand hover:underline"
					>
						<ArrowLeft className="size-3.5" />
						All Cohorts &amp; Courses
					</Link>

					<div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-center">
						<Reveal className="space-y-4 lg:col-span-7">
							<div className="flex flex-wrap items-center gap-2">
								<span className="rounded-full bg-pink-brand/20 px-3 py-1 font-mono text-xs font-semibold text-pink-brand">
									{cohort.track}
								</span>
								<span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/90">
									{cohort.durationLabel} · {cohort.deliveryMode}
								</span>
							</div>

							<h1 className="font-heading text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
								{cohort.name}
							</h1>
							<p className="max-w-2xl text-base leading-relaxed text-white/80">
								{cohort.description}
							</p>

							<ul className="space-y-2 pt-2">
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

						{/* Enrollment Card */}
						<div className="overflow-hidden rounded-2xl border border-white/15 bg-canvas text-ink shadow-2xl lg:col-span-5">
							<img
								src={cohort.image}
								alt={cohort.name}
								className="aspect-16/9 w-full object-cover"
							/>
							<div className="space-y-4 p-6">
								<div className="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-4">
									<div>
										<p className="font-mono text-2xl font-bold text-purple-deep">
											{cohort.feeFormatted}
										</p>
										<p className="mt-0.5 text-xs text-ink-muted">
											Full access to all courses in this cohort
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
										{pluralize(includedCourses.length, "course")} included
									</span>
									<span className="inline-flex items-center gap-1.5">
										<Users className="size-4 text-purple-brand" />
										{cohort.seatsLabel}
									</span>
								</div>

								<div className="space-y-2.5 pt-2">
									<Link
										to="/register"
										className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
									>
										<span>Register &amp; Enroll Now</span>
										<ArrowRight className="size-4" />
									</Link>
									<p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
										<Lock className="size-3.5" />
										Already enrolled?{" "}
										<Link
											to="/login"
											className="font-semibold text-purple-brand hover:underline"
										>
											Sign in to access lessons
										</Link>
									</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Courses Included in This Cohort */}
			<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
				<div className="mb-8 space-y-1">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-brand">
						Included Curriculum
					</p>
					<h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
						Courses in This Cohort ({includedCourses.length})
					</h2>
					<p className="text-sm text-ink-secondary">
						Click any course below to inspect its full modules, lessons, and
						learning outcomes.
					</p>
				</div>

				<div className="grid gap-6 md:grid-cols-2">
					{includedCourses.map((course) => (
						<article
							key={course.id}
							className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-canvas transition-all hover:border-purple-brand/40 hover:shadow-md"
						>
							<div className="aspect-16/9 w-full overflow-hidden bg-subtle">
								<img
									src={course.image}
									alt={course.title}
									className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
								/>
							</div>
							<div className="flex flex-1 flex-col p-6">
								<p className="text-xs font-semibold text-purple-brand">
									{course.level} · {course.instructorName}
								</p>
								<Link
									to="/courses/$slug"
									params={{ slug: course.slug }}
									className="mt-1 font-heading text-xl font-bold text-ink hover:text-purple-deep"
								>
									{course.title}
								</Link>
								<p className="mt-2 text-sm leading-relaxed text-ink-secondary">
									{course.summary}
								</p>

								<div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4 text-xs text-ink-muted">
									<span className="inline-flex items-center gap-1.5 font-medium text-ink">
										<Layers className="size-3.5 text-purple-brand" />
										{pluralize(course.modules.length, "module")} ·{" "}
										{pluralize(countLessons(course.modules), "lesson")}
									</span>
									<span className="inline-flex items-center gap-1">
										<Clock className="size-3.5" />
										{formatRuntime(course.modules)}
									</span>
								</div>

								<div className="mt-5 flex items-center justify-between gap-3">
									<Link
										to="/courses/$slug"
										params={{ slug: course.slug }}
										className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
									>
										<span>View Course Curriculum</span>
										<ArrowRight className="size-3.5" />
									</Link>
								</div>
							</div>
						</article>
					))}
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/cohorts/$slug")({
	component: CohortDetailPage,
});
