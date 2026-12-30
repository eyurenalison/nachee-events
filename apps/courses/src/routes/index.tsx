import { ImageReveal, Reveal, StaggerGroup, StaggerItem } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	ArrowUpRight,
	Calendar,
	Clock,
	Layers,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import {
	CATALOG_COHORTS,
	CATALOG_COURSES,
	countLessons,
	pluralize,
} from "../data/catalog";

const ROTATING_TOPICS = [
	"Wedding Production",
	"Sculptural Baking",
	"Corporate Galas",
	"Event Styling",
] as const;

const TRACK_TABS = [
	"All cohorts",
	"Event Management",
	"Bespoke Baking",
	"Corporate & Galas",
] as const;

type TrackTab = (typeof TRACK_TABS)[number];

function CoursesHomePage() {
	const { learner } = useLearnerAuthStore();
	const [topicIndex, setTopicIndex] = useState(0);
	const [activeTab, setActiveTab] = useState<TrackTab>("All cohorts");
	const prefersReduced = useReducedMotion();

	useEffect(() => {
		if (prefersReduced) return;
		const timer = window.setInterval(() => {
			setTopicIndex((prev) => (prev + 1) % ROTATING_TOPICS.length);
		}, 3400);
		return () => window.clearInterval(timer);
	}, [prefersReduced]);

	const filteredCohorts = useMemo(() => {
		if (activeTab === "All cohorts") return CATALOG_COHORTS;
		return CATALOG_COHORTS.filter((c) => c.track === activeTab);
	}, [activeTab]);

	const currentTopic = ROTATING_TOPICS[topicIndex] ?? ROTATING_TOPICS[0];

	return (
		<div>
			{/* 1. Compact Catalog-First Dark Plum-Obsidian Hero + Live Cohorts Grid */}
			<section className="relative overflow-hidden bg-[#160b24] pb-20 pt-10 text-white lg:pt-14">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 opacity-15 lg:grid lg:grid-cols-6"
				>
					{(["a", "b", "c", "d", "e", "f"] as const).map((col) => (
						<div key={col} className="border-l border-white/40" />
					))}
				</div>

				<div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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

					{/* Featured Cohorts Header + Track Tabs */}
					<div className="mt-12 flex flex-col justify-between gap-4 border-b border-white/15 pb-3 sm:flex-row sm:items-end">
						<div className="space-y-3">
							<h2 className="font-heading text-xl font-semibold text-white">
								Featured cohorts
							</h2>
							<div
								role="tablist"
								aria-label="Filter cohorts by track"
								className="-mx-4 flex flex-nowrap items-center gap-x-6 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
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
							<span>See all cohorts</span>
							<ArrowUpRight className="size-4" />
						</Link>
					</div>

					{/* Clickable Cohort Cards — Each Links to /cohorts/$slug */}
					<StaggerGroup
						key={activeTab}
						className="mt-6 grid gap-5 md:grid-cols-3"
					>
						{filteredCohorts.map((cohort, idx) => {
							const coursesInCohort = CATALOG_COURSES.filter(
								(c) => c.cohortSlug === cohort.slug,
							);
							const lessonsCount = coursesInCohort.reduce(
								(s, c) => s + countLessons(c.modules),
								0,
							);
							return (
								<StaggerItem key={cohort.slug} className="flex">
									<Link
										to="/cohorts/$slug"
										params={{ slug: cohort.slug }}
										className="group flex w-full flex-col justify-between overflow-hidden rounded-2xl bg-canvas text-ink shadow-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl"
									>
										<div>
											<div className="relative aspect-16/10 w-full overflow-hidden bg-subtle">
												<img
													src={cohort.image}
													alt={cohort.name}
													loading="lazy"
													className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
												/>
												<span className="absolute left-3 top-3 rounded-full bg-[#160b24]/90 px-3 py-1 font-mono text-[11px] font-semibold text-white">
													{cohort.durationLabel}
												</span>
											</div>
											<div className="p-6">
												<div className="flex flex-wrap items-center gap-2">
													<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
														<span className="size-1.5 rounded-full bg-pink-vivid" />
														{cohort.track}
													</span>
													<span className="font-mono text-xs font-semibold text-purple-brand">
														{cohort.feeFormatted}
													</span>
												</div>

												<h3 className="font-heading mt-3 text-lg font-semibold leading-snug text-ink group-hover:text-purple-brand">
													{cohort.name}
												</h3>
												<p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
													{cohort.description}
												</p>
											</div>
										</div>

										<div className="flex items-center justify-between border-t border-border-subtle px-6 py-4">
											<span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
												<Calendar className="size-3.5 text-purple-brand" />
												Starts {cohort.startDate} ·{" "}
												{pluralize(lessonsCount, "lesson")}
											</span>
											<span
												aria-hidden="true"
												className="font-heading text-2xl font-light leading-none text-border-subtle transition-colors group-hover:text-pink-brand"
											>
												0{idx + 1}
											</span>
										</div>
									</Link>
								</StaggerItem>
							);
						})}
					</StaggerGroup>
				</div>
			</section>

			{/* 2. Light Alabaster Band — Studio Spotlight + Courses Inside Cohorts */}
			<section
				id="starting-soon"
				className="bg-[#f5f3f8] px-4 py-20 sm:px-6 lg:px-8"
			>
				<div className="mx-auto max-w-7xl">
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
								Register and enroll in any cohort to unlock structured modules,
								WebVTT captions, automatic resume, and verified completion
								credentials.
							</p>
							<div className="pt-2">
								<Link
									to={learner ? "/dashboard" : "/register"}
									className="inline-flex min-h-11 items-center gap-2 rounded-full bg-canvas px-5 py-2.5 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
								>
									<span>
										{learner ? "Go to My Learning" : "Create learner account"}
									</span>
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

					{/* Courses Inside Cohorts — Each Links to /courses/$slug */}
					<Reveal className="flex items-end justify-between gap-4">
						<div>
							<h2 className="font-heading text-2xl font-semibold text-ink sm:text-3xl">
								Explore course curricula
							</h2>
							<p className="mt-1 text-sm text-ink-muted">
								Inspect modules, lessons, and learning outcomes before enrolling
								in a cohort.
							</p>
						</div>
						<Link
							to="/courses"
							className="hidden min-h-11 items-center gap-1 text-sm font-semibold text-purple-brand hover:underline sm:inline-flex"
						>
							<span>Browse cohorts</span>
							<ArrowUpRight className="size-4" />
						</Link>
					</Reveal>

					<StaggerGroup className="mt-8 grid gap-6 lg:grid-cols-3">
						{CATALOG_COURSES.map((course) => (
							<StaggerItem key={course.slug} className="flex">
								<Link
									to="/courses/$slug"
									params={{ slug: course.slug }}
									className="group flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-canvas p-6 transition-all duration-200 hover:-translate-y-1 hover:border-purple-brand/40 hover:shadow-lg"
								>
									<div className="grid grid-cols-12 gap-4">
										<div className="col-span-7 space-y-2">
											<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
												<span className="size-1.5 rounded-full bg-pink-vivid" />
												{course.level}
											</span>
											<h3 className="font-heading text-lg font-semibold leading-snug text-ink group-hover:text-purple-brand">
												{course.title}
											</h3>
											<p className="inline-flex items-center gap-1 text-xs text-ink-muted">
												<Layers className="size-3.5 text-purple-brand" />
												{pluralize(course.modules.length, "module")} ·{" "}
												{pluralize(countLessons(course.modules), "lesson")}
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

									<div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-4">
										<div>
											<p className="font-heading text-sm font-semibold text-ink">
												{course.instructorName}
											</p>
											<p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
												{course.subtitle}
											</p>
										</div>
										<Clock className="size-4 shrink-0 text-ink-muted" />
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
