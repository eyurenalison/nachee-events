import { ImageReveal, Reveal, StaggerGroup, StaggerItem } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	ArrowUpRight,
	BookOpen,
	Calendar,
	CheckCircle2,
	Layers,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useCoursesCatalog } from "@/lib/courses-catalog";
import { useEnrollmentStore } from "@/stores/enrollment-store";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import { countLessons, pluralize } from "../data/catalog";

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
	const { cohorts, courses } = useCoursesCatalog();
	const isEnrolledInCohort = useEnrollmentStore((s) => s.isEnrolledInCohort);
	const hydrateEnrollments = useEnrollmentStore((s) => s.hydrateEnrollments);
	const [topicIndex, setTopicIndex] = useState(0);
	const [activeTab, setActiveTab] = useState<TrackTab>("All cohorts");
	const prefersReduced = useReducedMotion();

	useEffect(() => {
		if (learner?.id) {
			void hydrateEnrollments(learner.id);
		}
	}, [learner?.id, hydrateEnrollments]);

	useEffect(() => {
		if (prefersReduced) return;
		const timer = window.setInterval(() => {
			setTopicIndex((prev) => (prev + 1) % ROTATING_TOPICS.length);
		}, 3400);
		return () => window.clearInterval(timer);
	}, [prefersReduced]);

	const filteredCohorts = useMemo(() => {
		if (activeTab === "All cohorts") return cohorts;
		return cohorts.filter((c) => c.track === activeTab);
	}, [activeTab, cohorts]);

	const currentTopic = ROTATING_TOPICS[topicIndex] ?? ROTATING_TOPICS[0];

	return (
		<div>
			{/* 1. Cohort-First Dark Plum-Obsidian Hero + Featured Cohorts */}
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
						<p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
							Join structured cohorts with full courses, step-by-step modules,
							private 720p HD lessons, and verified completion certificates.
						</p>
					</div>

					{/* Featured Cohorts Header + Single-Row Track Tabs */}
					<div className="mt-10 flex flex-col justify-between gap-4 border-b border-white/15 pb-3 sm:flex-row sm:items-end">
						<div className="space-y-3">
							<h2 className="font-heading text-xl font-semibold text-white">
								Open cohorts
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
							<span>Browse all cohorts</span>
							<ArrowUpRight className="size-4" />
						</Link>
					</div>

					{/* Cohort-First Cards Showing True Hierarchy (Courses · Modules · Lessons) */}
					<StaggerGroup
						key={activeTab}
						className="mt-6 grid gap-6 md:grid-cols-3"
					>
						{filteredCohorts.map((cohort) => {
							const coursesInCohort = courses.filter(
								(c) => c.cohortSlug === cohort.slug,
							);
							const modulesCount = coursesInCohort.reduce(
								(s, c) => s + c.modules.length,
								0,
							);
							const lessonsCount = coursesInCohort.reduce(
								(s, c) => s + countLessons(c.modules),
								0,
							);
							const enrolled = isEnrolledInCohort(learner?.id, cohort.slug);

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
											</div>
											<div className="p-6">
												<div className="flex flex-wrap items-center justify-between gap-2">
													<span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-xs font-semibold text-purple-deep">
														<span className="size-1.5 rounded-full bg-pink-vivid" />
														{cohort.track}
													</span>
													<span className="font-mono text-sm font-bold text-purple-deep">
														{cohort.feeFormatted}
													</span>
												</div>

												<h3 className="font-heading mt-3 text-lg font-semibold leading-snug text-ink group-hover:text-purple-brand">
													{cohort.name}
												</h3>
												<p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
													{cohort.description}
												</p>

												{/* Explicit 4-Level Hierarchy Summary */}
												<div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-ink-secondary">
													<span className="inline-flex items-center gap-1">
														<BookOpen className="size-3.5 text-purple-brand" />
														{pluralize(coursesInCohort.length, "course")}
													</span>
													<span className="inline-flex items-center gap-1">
														<Layers className="size-3.5 text-purple-brand" />
														{pluralize(modulesCount, "module")} ·{" "}
														{pluralize(lessonsCount, "lesson")}
													</span>
												</div>
											</div>
										</div>

										<div className="flex items-center justify-between border-t border-border-subtle px-6 py-4">
											<span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
												<Calendar className="size-3.5 text-purple-brand" />
												Starts {cohort.startDate}
											</span>
											<span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-deep group-hover:text-purple-brand">
												<span>
													{enrolled ? "Continue Learning" : "Explore Cohort"}
												</span>
												<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
											</span>
										</div>
									</Link>
								</StaggerItem>
							);
						})}
					</StaggerGroup>
				</div>
			</section>

			{/* 2. Studio Standard Banner + How Cohorts Work */}
			<section className="bg-[#f5f3f8] px-4 py-16 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-7xl">
					<Reveal className="grid overflow-hidden rounded-2xl bg-[#160b24] text-white lg:grid-cols-12 lg:items-center">
						<div className="space-y-4 p-8 sm:p-10 lg:col-span-7">
							<span className="inline-flex items-center rounded-full bg-pink-brand px-3 py-1 text-xs font-bold text-[#160b24]">
								How Nachee Cohorts Work
							</span>
							<h2 className="font-heading text-2xl font-semibold sm:text-3xl">
								One cohort enrollment unlocks every course, module &amp; HD
								lesson inside.
							</h2>
							<p className="max-w-xl text-sm leading-relaxed text-white/75">
								Watch free preview lessons before you decide. When you enroll,
								your curriculum is pinned to your cohort version with automatic
								resume and a verified completion certificate.
							</p>
							<div className="pt-2">
								<Link
									to={learner ? "/dashboard" : "/courses"}
									className="inline-flex min-h-11 items-center gap-2 rounded-full bg-canvas px-5 py-2.5 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
								>
									<span>
										{learner ? "Go to My Learning" : "Browse Open Cohorts"}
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
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/")({
	component: CoursesHomePage,
});
