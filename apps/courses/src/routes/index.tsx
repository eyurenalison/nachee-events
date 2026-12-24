import { ImageReveal, Reveal, StaggerGroup, StaggerItem } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";

const ROTATING_TOPICS = [
	"Wedding Production",
	"Sculptural Baking",
	"Corporate Galas",
	"Event Styling",
] as const;

const TRACK_TABS = [
	"All courses",
	"Event Management",
	"Bespoke Baking",
	"Corporate & Galas",
] as const;

type TrackTab = (typeof TRACK_TABS)[number];

interface CohortCard {
	rank: number;
	slug: string;
	track: Exclude<TrackTab, "All courses">;
	mode: string;
	secondaryBadge: string;
	title: string;
	schedule: string;
	studioLine: string;
	credential: string;
	image: string;
}

const COHORT_CATALOG: readonly CohortCard[] = [
	{
		rank: 1,
		slug: "wedding-production-mastery",
		track: "Event Management",
		mode: "Cohort",
		secondaryBadge: "Private HD",
		title: "Modern Wedding Production & Client Orchestration",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Events Studio",
		credential:
			"Traditional & white wedding timelines, vendor direction & guest care",
		image: "/images/course-wedding.jpg",
	},
	{
		rank: 2,
		slug: "artisan-celebration-baking",
		track: "Bespoke Baking",
		mode: "Cohort",
		secondaryBadge: "Studio Demos",
		title: "Sculptural Tiered Cakes & Event Baking Business",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Baking Studio",
		credential: "Structural stacking, smooth finishes, sugar florals & pricing",
		image: "/images/course-baking.jpg",
	},
	{
		rank: 3,
		slug: "corporate-gala-operations",
		track: "Corporate & Galas",
		mode: "Cohort",
		secondaryBadge: "Private HD",
		title: "Corporate Events, Launches & Gala Operations",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Production Team",
		credential:
			"Run-of-show design, executive hospitality & multi-vendor staging",
		image: "/images/course-corporate.jpg",
	},
	{
		rank: 4,
		slug: "editorial-tablescape-design",
		track: "Event Management",
		mode: "Cohort",
		secondaryBadge: "Verified Cert",
		title: "Editorial Floral & Tablescape Styling Foundations",
		schedule: "Structured Cohort • WebVTT Captions",
		studioLine: "Nachee Events Studio",
		credential: "Color palettes, lighting harmony & room flow architecture",
		image: "/images/academy-hero-bright.jpg",
	},
	{
		rank: 5,
		slug: "bespoke-cake-transport-pricing",
		track: "Bespoke Baking",
		mode: "Cohort",
		secondaryBadge: "Verified Cert",
		title: "Luxury Cake Logistics, Packaging & Client Quotations",
		schedule: "Structured Cohort • WebVTT Captions",
		studioLine: "Nachee Baking Studio",
		credential: "Safe multi-tier transport, deposit schedules & margin clarity",
		image: "/images/course-baking.jpg",
	},
	{
		rank: 6,
		slug: "client-consultation-to-contract",
		track: "Corporate & Galas",
		mode: "Cohort",
		secondaryBadge: "Private HD",
		title: "From Consultation to Confirmed Booking & Run-of-Show",
		schedule: "Structured Cohort • Pinned Curriculum",
		studioLine: "Nachee Production Team",
		credential: "Scoping proposals, milestone invoices & calm event delivery",
		image: "/images/course-corporate.jpg",
	},
] as const;

function CoursesHomePage() {
	const [topicIndex, setTopicIndex] = useState(0);
	const [activeTab, setActiveTab] = useState<TrackTab>("All courses");
	const prefersReduced = useReducedMotion();

	useEffect(() => {
		if (prefersReduced) return;
		const timer = window.setInterval(() => {
			setTopicIndex((prev) => (prev + 1) % ROTATING_TOPICS.length);
		}, 3400);
		return () => window.clearInterval(timer);
	}, [prefersReduced]);

	const filteredCohorts = useMemo(() => {
		if (activeTab === "All courses") return COHORT_CATALOG;
		return COHORT_CATALOG.filter((c) => c.track === activeTab);
	}, [activeTab]);

	const currentTopic = ROTATING_TOPICS[topicIndex] ?? ROTATING_TOPICS[0];

	return (
		<div>
			{/* 1. Compact Catalog-First Dark Plum-Obsidian Hero + Ranked Grid Above the Fold (Maven Pattern) */}
			<section className="relative overflow-hidden bg-[#160b24] pb-20 pt-10 text-white lg:pt-14">
				{/* Subtle architectural vertical flutes on right */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 opacity-15 lg:grid lg:grid-cols-6"
				>
					{(["a", "b", "c", "d", "e", "f"] as const).map((col) => (
						<div key={col} className="border-l border-white/40" />
					))}
				</div>

				<div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					{/* Compact Typographic Serif Hero */}
					<div className="max-w-3xl">
						<h1 className="font-heading text-4xl font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-5xl lg:text-[3.5rem]">
							<span>Learn </span>
							<span className="inline-block min-w-56 text-pink-brand">
								<AnimatePresence mode="wait">
									<motion.span
										key={currentTopic}
										initial={prefersReduced ? false : { opacity: 0, y: 8 }}
										animate={{ opacity: 1, y: 0 }}
										exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
										transition={{ duration: 0.35 }}
										className="inline-block"
									>
										{currentTopic}
									</motion.span>
								</AnimatePresence>
							</span>
							<span className="block text-white/95">
								from Nachee Events studio.
							</span>
						</h1>
					</div>

					{/* Featured Cohorts Header + Underline Category Tabs (Immediately Above the Fold) */}
					<div className="mt-12 flex flex-col justify-between gap-4 border-b border-white/15 pb-3 sm:flex-row sm:items-end">
						<div className="space-y-3">
							<h2 className="font-heading text-xl font-semibold text-white">
								Featured cohorts
							</h2>
							<div
								role="tablist"
								aria-label="Filter cohorts by track"
								className="flex flex-wrap items-center gap-x-6 gap-y-2"
							>
								{TRACK_TABS.map((tab) => {
									const isActive = tab === activeTab;
									return (
										<button
											key={tab}
											type="button"
											role="tab"
											aria-selected={isActive}
											onClick={() => setActiveTab(tab)}
											className={`relative min-h-11 whitespace-nowrap pb-2 text-sm font-medium transition-colors cursor-pointer ${
												isActive
													? "text-white"
													: "text-white/60 hover:text-white"
											}`}
										>
											{tab}
											{isActive && (
												<motion.span
													layoutId="cohort-tab-underline"
													transition={{
														type: "spring",
														stiffness: 420,
														damping: 32,
													}}
													className="absolute inset-x-0 bottom-0 h-0.5 bg-pink-brand"
												/>
											)}
										</button>
									);
								})}
							</div>
						</div>

						<Link
							to="/courses"
							className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white/80 hover:text-pink-brand"
						>
							<span>See all</span>
							<ArrowUpRight className="size-4" />
						</Link>
					</div>

					{/* Unified White 3-Column Ranked Shell on Desktop, Individual Cards on Mobile */}
					<StaggerGroup
						key={activeTab}
						className="mt-6 grid gap-3 md:grid-cols-3 md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:border-white/15 md:bg-canvas md:shadow-2xl"
					>
						{filteredCohorts.map((course, idx) => (
							<StaggerItem key={course.slug} className="flex">
								<Link
									to="/courses"
									className="group relative flex w-full flex-col justify-between rounded-2xl bg-canvas p-6 text-ink transition-colors hover:bg-[#f7f4fb] md:rounded-none md:border-b md:border-r md:border-border-subtle"
								>
									<div>
										<div className="flex flex-wrap items-center gap-2">
											<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
												<span className="size-1.5 rounded-full bg-pink-vivid" />
												{course.mode}
											</span>
											<span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
												<Play className="size-3" aria-hidden="true" />
												{course.secondaryBadge}
											</span>
										</div>

										<h3 className="font-heading mt-4 text-lg font-semibold leading-snug text-ink group-hover:text-purple-brand">
											{course.title}
										</h3>
										<p className="mt-2 text-xs font-medium text-ink-muted">
											{course.schedule}
										</p>
									</div>

									<div className="mt-6 flex items-end justify-between gap-4">
										<div className="flex items-center gap-2.5">
											<img
												src={course.image}
												alt=""
												loading="lazy"
												className="size-8 rounded-full object-cover ring-1 ring-border-subtle"
											/>
											<span className="text-xs font-semibold text-ink-secondary">
												{course.studioLine}
											</span>
										</div>
										<span
											aria-hidden="true"
											className="font-heading text-4xl font-light leading-none text-border-subtle transition-colors group-hover:text-pink-brand"
										>
											{idx + 1}
										</span>
									</div>
								</Link>
							</StaggerItem>
						))}
					</StaggerGroup>
				</div>
			</section>

			{/* 2. Light Alabaster Band — Studio Spotlight Banner + Standard Cohort Cards (Maven Pattern) */}
			<section
				id="starting-soon"
				className="bg-[#f5f3f8] px-4 py-20 sm:px-6 lg:px-8"
			>
				<div className="mx-auto max-w-7xl">
					{/* Full-Width Dark Rounded Feature Banner */}
					<Reveal className="mb-16 grid overflow-hidden rounded-2xl bg-[#160b24] text-white lg:grid-cols-12 lg:items-center">
						<div className="space-y-4 p-8 sm:p-10 lg:col-span-7">
							<span className="inline-flex items-center rounded-full bg-pink-brand px-3 py-1 text-xs font-bold text-[#160b24]">
								Cohort Standard
							</span>
							<h2 className="font-heading text-2xl font-semibold sm:text-3xl">
								Private HD lessons, pinned curricula &amp; verified PDF
								certificates.
							</h2>
							<p className="max-w-xl text-sm leading-relaxed text-white/75">
								Every enrolled learner gets a dedicated single-session workspace
								with WebVTT captions, automatic resume, and verified completion
								credentials.
							</p>
							<div className="pt-2">
								<Link
									to="/register"
									className="inline-flex min-h-11 items-center gap-2 rounded-full bg-canvas px-5 py-2.5 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
								>
									<span>Create learner account</span>
									<ArrowRight className="size-4" />
								</Link>
							</div>
						</div>

						<div className="h-56 overflow-hidden lg:col-span-5 lg:h-full">
							<ImageReveal
								src="/images/academy-hero-bright.jpg"
								alt="Nachee Events studio loft with moodboards and tiered cake"
								className="h-full w-full"
							/>
						</div>
					</Reveal>

					{/* Standard Cohort Cards (3-Column White Cards with Studio Portrait & Hairline Attribution) */}
					<Reveal className="flex items-end justify-between gap-4">
						<div>
							<h2 className="font-heading text-2xl font-semibold text-ink sm:text-3xl">
								Cohorts starting soon
							</h2>
							<p className="mt-1 text-sm text-ink-muted">
								Structured tracks across event management, bespoke baking, and
								production operations.
							</p>
						</div>
						<Link
							to="/courses"
							className="hidden min-h-11 items-center gap-1 text-sm font-semibold text-purple-brand hover:underline sm:inline-flex"
						>
							<span>Browse catalog</span>
							<ArrowUpRight className="size-4" />
						</Link>
					</Reveal>

					<StaggerGroup className="mt-8 grid gap-6 lg:grid-cols-3">
						{COHORT_CATALOG.slice(0, 3).map((course) => (
							<StaggerItem key={course.slug} className="flex">
								<Link
									to="/courses"
									className="group flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-canvas p-6 transition-all duration-200 hover:-translate-y-1 hover:border-purple-brand/40 hover:shadow-lg"
								>
									<div className="grid grid-cols-12 gap-4">
										<div className="col-span-7 space-y-2.5">
											<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
												<span className="size-1.5 rounded-full bg-pink-vivid" />
												{course.mode}
											</span>
											<h3 className="font-heading text-lg font-semibold leading-snug text-ink group-hover:text-purple-brand">
												{course.title}
											</h3>
											<p className="text-xs text-ink-muted">
												{course.schedule}
											</p>
										</div>

										<div className="col-span-5">
											<div className="aspect-square overflow-hidden rounded-xl bg-subtle">
												<img
													src={course.image}
													alt={course.title}
													loading="lazy"
													className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
												/>
											</div>
										</div>
									</div>

									<div className="mt-5 border-t border-border-subtle pt-4">
										<p className="font-heading text-sm font-semibold text-ink">
											{course.studioLine}
										</p>
										<p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
											{course.credential}
										</p>
									</div>
								</Link>
							</StaggerItem>
						))}
					</StaggerGroup>
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/")({
	component: CoursesHomePage,
});
