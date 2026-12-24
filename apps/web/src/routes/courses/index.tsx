import { Breadcrumbs, SplitCtaContent, WordBoxHeading } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

const COURSES_PREVIEW = [
	{
		tag: "Cohort Learning",
		title: "Modern Wedding Production & Client Orchestration",
		image: "/images/hero-luxury-bright.jpg",
		summary:
			"Full-lifecycle traditional & white wedding planning, vendor timelines, budgets, and luxury guest hospitality.",
	},
	{
		tag: "Baking Studio",
		title: "Sculptural Tiered Cakes & Event Baking Business",
		image: "/images/editorial-cake-bright.jpg",
		summary:
			"Structural cake engineering, clean matte finishes, wafer florals, transport logistics, and pricing.",
	},
	{
		tag: "Corporate Production",
		title: "Corporate Events, Launches & Gala Operations",
		image: "/images/story-corporate.jpg",
		summary:
			"Run-of-show design, executive hospitality, sponsor staging, and seamless multi-vendor production.",
	},
] as const;

function CoursesPublicPage() {
	const coursesAppUrl =
		import.meta.env.VITE_COURSES_WEB_URL ?? "http://localhost:5174";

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
								Nachee Events • Dedicated Learning Platform
							</p>
							<WordBoxHeading
								as="h1"
								words={["Cohort-Based", "Courses"]}
								className="text-display-section"
							/>
							<p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
								Structured online cohorts with immutable pinned curricula,
								private HD lessons, and verified completion certificates on our
								dedicated learning platform.
							</p>
						</div>

						<a
							href={coursesAppUrl}
							target="_blank"
							rel="noreferrer"
							className="group shrink-0 self-start lg:self-end"
						>
							<SplitCtaContent label="Open Learning Platform" tone="dark" />
						</a>
					</div>
				</div>
			</section>

			{/* Borderless Editorial 3-Column Cohort Showcase */}
			<section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
				<div className="grid gap-8 lg:grid-cols-3">
					{COURSES_PREVIEW.map((course) => (
						<article
							key={course.title}
							className="group flex flex-col justify-between border-b border-border-subtle pb-8"
						>
							<div>
								<div className="relative aspect-4/3 w-full overflow-hidden bg-editorial">
									<img
										src={course.image}
										alt={course.title}
										loading="lazy"
										className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-104"
									/>
									<span className="text-mono-meta absolute left-3 top-3 bg-canvas px-2.5 py-1 text-ink">
										{course.tag}
									</span>
								</div>
								<h2 className="text-heading-card mt-5 text-ink">
									{course.title}
								</h2>
								<p className="mt-2 text-sm leading-relaxed text-ink-secondary">
									{course.summary}
								</p>
							</div>

							<div className="mt-6 flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
								<a
									href={coursesAppUrl}
									target="_blank"
									rel="noreferrer"
									className="text-mono-meta inline-flex min-h-11 items-center gap-1.5 text-purple-deep hover:text-pink-vivid"
								>
									<span>View Cohort</span>
									<ArrowUpRight className="size-3.5" />
								</a>
								<Link
									to="/consult"
									className="text-mono-meta inline-flex min-h-11 items-center text-ink-muted hover:text-ink"
								>
									Ask a Question
								</Link>
							</div>
						</article>
					))}
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/courses/")({
	component: CoursesPublicPage,
});
