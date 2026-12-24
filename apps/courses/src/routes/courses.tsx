import { Reveal, StaggerGroup, StaggerItem } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Play } from "lucide-react";

const CATALOG_PREVIEW = [
	{
		slug: "wedding-production-mastery",
		tag: "Cohort",
		secondaryBadge: "Private HD",
		title: "Modern Wedding Production & Client Orchestration",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Events Studio",
		image: "/images/course-wedding.jpg",
		summary:
			"Full-lifecycle traditional & white wedding planning, vendor management, and elevated guest experience.",
	},
	{
		slug: "artisan-celebration-baking",
		tag: "Cohort",
		secondaryBadge: "Studio Demos",
		title: "Sculptural Tiered Cakes & Event Baking Business",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Baking Studio",
		image: "/images/course-baking.jpg",
		summary:
			"Structural cake engineering, matte finishes, wafer florals, transport safety, and profitable pricing.",
	},
	{
		slug: "corporate-gala-operations",
		tag: "Cohort",
		secondaryBadge: "Private HD",
		title: "Corporate Events, Launches & Gala Operations",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Production Team",
		image: "/images/course-corporate.jpg",
		summary:
			"Executive event production, staging flow, registration logistics, and high-touch corporate hospitality.",
	},
] as const;

function CoursesCatalogPage() {
	return (
		<div>
			<section className="bg-[#160b24] px-4 py-12 text-white sm:px-6 lg:px-8 lg:py-16">
				<Reveal className="mx-auto max-w-7xl space-y-3">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-pink-brand">
						Course Catalogue
					</p>
					<h1 className="font-heading text-3xl font-semibold tracking-tight text-white sm:text-5xl">
						Upcoming Cohorts &amp; Curricula
					</h1>
					<p className="max-w-2xl text-base text-white/75">
						Structured online cohorts in event management, bespoke baking, and
						production operations with verified completion certificates.
					</p>
				</Reveal>
			</section>

			<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
				<StaggerGroup className="grid gap-6 lg:grid-cols-3">
					{CATALOG_PREVIEW.map((course) => (
						<StaggerItem key={course.slug} className="flex">
							<article className="group flex w-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-canvas transition-all duration-200 hover:-translate-y-1 hover:border-purple-brand/40 hover:shadow-lg">
								<div className="aspect-16/10 w-full overflow-hidden bg-subtle">
									<img
										src={course.image}
										alt={course.title}
										loading="lazy"
										className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
									/>
								</div>

								<div className="flex flex-1 flex-col justify-between p-6">
									<div className="space-y-3">
										<div className="flex flex-wrap items-center gap-2">
											<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
												<span className="size-1.5 rounded-full bg-pink-vivid" />
												{course.tag}
											</span>
											<span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
												<Play className="size-3" aria-hidden="true" />
												{course.secondaryBadge}
											</span>
										</div>

										<h2 className="font-heading text-lg font-semibold leading-snug text-ink">
											{course.title}
										</h2>
										<p className="text-xs font-medium text-ink-muted">
											{course.schedule}
										</p>
										<p className="text-sm leading-relaxed text-ink-secondary">
											{course.summary}
										</p>
									</div>

									<div className="mt-6 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
										<span className="text-xs font-semibold text-ink-muted">
											{course.studioLine}
										</span>
										<Link
											to="/register"
											className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#160b24] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-purple-brand"
										>
											<span>Enroll Now</span>
											<ArrowRight className="size-3.5" />
										</Link>
									</div>
								</div>
							</article>
						</StaggerItem>
					))}
				</StaggerGroup>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/courses")({
	component: CoursesCatalogPage,
});
