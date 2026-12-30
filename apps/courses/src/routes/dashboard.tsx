import { Button, Reveal } from "@nachee/ui";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowRight,
	Award,
	Bell,
	BookOpen,
	Calendar,
	CheckCircle2,
	Clock,
	Lock,
	Play,
	User,
} from "lucide-react";
import { useState } from "react";
import { useLearnerAuthStore } from "../stores/learner-auth-store";

interface EnrolledCourseItem {
	slug: string;
	cohortName: string;
	cohortDuration: string;
	title: string;
	instructor: string;
	image: string;
	version: string;
	progressPercent: number;
	completedLessons: number;
	totalLessons: number;
	currentLessonTitle: string;
	nextReleaseLabel: string;
	bucket: "in_progress" | "upcoming";
}

const ENROLLED_COURSES: readonly EnrolledCourseItem[] = [
	{
		slug: "luxury-wedding-planning-mastery",
		cohortName: "Spring 2027 Luxury Event Direction Cohort",
		cohortDuration: "8 Weeks",
		title: "Luxury Wedding Planning & Event Direction",
		instructor: "Nachee Events Lead Director",
		image: "/images/course-wedding.jpg",
		version: "v1 · Pinned",
		progressPercent: 33,
		completedLessons: 1,
		totalLessons: 3,
		currentLessonTitle: "Lesson 2: Pricing, Margins & Deposit Schedules",
		nextReleaseLabel: "Module 2 unlocked",
		bucket: "in_progress",
	},
	{
		slug: "sculptural-celebration-cake-craft",
		cohortName: "March 2027 Bespoke Cake & Sugar Floristry Cohort",
		cohortDuration: "6 Weeks",
		title: "Sculptural Celebration Cake & Sugar Floristry",
		instructor: "Nachee Baking Studio",
		image: "/images/course-baking.jpg",
		version: "v1 · Pinned",
		progressPercent: 0,
		completedLessons: 0,
		totalLessons: 2,
		currentLessonTitle:
			"Lesson 1: Dowelling, Center-Rodding & Tier Engineering",
		nextReleaseLabel: "Starts Mar 08, 2027",
		bucket: "upcoming",
	},
];

function LearnerDashboardPage() {
	const { learner } = useLearnerAuthStore();
	const navigate = useNavigate();
	const [filter, setFilter] = useState<"all" | "in_progress" | "upcoming">(
		"all",
	);

	if (!learner) {
		return (
			<div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
				<div className="rounded-3xl border border-border-subtle bg-canvas p-10 shadow-sm">
					<div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#f3eff8] text-purple-deep">
						<Lock className="size-6" />
					</div>
					<h1 className="font-heading mt-5 text-2xl font-bold text-ink">
						Sign in to access My Learning
					</h1>
					<p className="mt-2 text-sm text-ink-secondary">
						Access your enrolled cohorts, private HD studio lessons, progress
						tracking, and completion certificates.
					</p>
					<div className="mt-6 flex flex-wrap items-center justify-center gap-3">
						<Button
							type="button"
							variant="deep"
							onClick={() => void navigate({ to: "/login" })}
						>
							Sign In
						</Button>
						<Button
							type="button"
							variant="outline"
							onClick={() => void navigate({ to: "/register" })}
						>
							Create Account
						</Button>
					</div>
				</div>
			</div>
		);
	}

	const primaryCourse = ENROLLED_COURSES[0];
	const visibleCourses =
		filter === "all"
			? ENROLLED_COURSES
			: ENROLLED_COURSES.filter((c) => c.bucket === filter);

	return (
		<div className="min-h-svh bg-[#f5f3f8] pb-20">
			{/* Clean Editorial Greeting Bar */}
			<section className="border-b border-border-subtle bg-canvas px-4 py-8 sm:px-6 lg:px-8">
				<div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center">
					<Reveal className="flex items-center gap-4">
						<div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#160b24] font-heading text-lg font-bold text-pink-brand">
							{learner.initials}
						</div>
						<div>
							<p className="font-mono text-[11px] uppercase tracking-[0.2em] text-purple-brand">
								My Learning Workspace
							</p>
							<h1 className="font-heading mt-0.5 text-2xl font-bold text-ink sm:text-3xl">
								Welcome back, {learner.name.split(" ")[0]}
							</h1>
							<p className="text-xs text-ink-muted">
								{learner.location} · {learner.email}
							</p>
						</div>
					</Reveal>

					<div className="flex flex-wrap items-center gap-2.5">
						<Link
							to="/profile"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
						>
							<User className="size-3.5" />
							<span>Profile</span>
						</Link>
						<Link
							to="/notifications"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep"
						>
							<Bell className="size-3.5 text-purple-brand" />
							<span>1 Unread</span>
						</Link>
						<Link
							to="/courses"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#160b24] px-4 text-xs font-semibold text-white hover:bg-purple-brand"
						>
							<span>Browse Cohorts</span>
							<ArrowRight className="size-3.5" />
						</Link>
					</div>
				</div>
			</section>

			<div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:px-8">
				{/* Clean 3-Metric Overview (compact 3-col native tiles on mobile) */}
				<div className="grid grid-cols-3 gap-2.5 sm:gap-4">
					<div className="rounded-2xl border border-border-subtle bg-canvas p-3.5 sm:p-5">
						<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:text-[11px]">
							Cohorts
						</p>
						<p className="mt-1 font-heading text-2xl font-bold text-ink sm:text-3xl">
							{ENROLLED_COURSES.length}
							<span className="ml-1.5 hidden text-xs font-normal text-ink-muted sm:inline">
								active
							</span>
						</p>
					</div>
					<div className="rounded-2xl border border-border-subtle bg-canvas p-3.5 sm:p-5">
						<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:text-[11px]">
							Lessons
						</p>
						<p className="mt-1 font-heading text-2xl font-bold text-purple-deep sm:text-3xl">
							1
							<span className="ml-1 text-xs font-normal text-ink-muted">
								/ 5
							</span>
						</p>
					</div>
					<div className="rounded-2xl border border-border-subtle bg-canvas p-3.5 sm:p-5">
						<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:text-[11px]">
							Certs
						</p>
						<p className="mt-1 font-heading text-2xl font-bold text-ink sm:text-3xl">
							0
							<span className="ml-1.5 hidden text-xs font-normal text-ink-muted sm:inline">
								at 85%
							</span>
						</p>
					</div>
				</div>

				{/* Continue Learning Spotlight Card */}
				{primaryCourse && (
					<section className="overflow-hidden rounded-3xl border border-border-subtle bg-[#160b24] text-white shadow-xl">
						<div className="grid lg:grid-cols-12">
							<div className="relative aspect-16/10 bg-black/40 lg:col-span-5 lg:aspect-auto">
								<img
									src={primaryCourse.image}
									alt={primaryCourse.title}
									className="h-full w-full object-cover opacity-90"
								/>
							</div>

							<div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
								<div className="space-y-3">
									<div className="flex flex-wrap items-center gap-2 text-xs">
										<span className="rounded-full bg-pink-brand px-3 py-0.5 font-semibold text-[#160b24]">
											Continue Learning
										</span>
										<span className="text-white/70">
											{primaryCourse.cohortName}
										</span>
									</div>

									<h2 className="font-heading text-2xl font-bold leading-snug text-white sm:text-3xl">
										{primaryCourse.title}
									</h2>
									<p className="text-sm text-white/75">
										Next up:{" "}
										<strong className="text-white">
											{primaryCourse.currentLessonTitle}
										</strong>
									</p>

									<div className="space-y-1.5 pt-2">
										<div className="flex items-center justify-between text-xs">
											<span className="font-semibold text-pink-brand">
												{primaryCourse.progressPercent}% Complete
											</span>
											<span className="font-mono text-white/60">
												{primaryCourse.completedLessons} /{" "}
												{primaryCourse.totalLessons} lessons
											</span>
										</div>
										<div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
											<div
												className="h-full rounded-full bg-pink-brand transition-all"
												style={{ width: `${primaryCourse.progressPercent}%` }}
											/>
										</div>
									</div>
								</div>

								<div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
									<span className="inline-flex items-center gap-1.5 text-xs text-white/70">
										<Clock className="size-4 text-pink-brand" />
										Auto-resume enabled · {primaryCourse.version}
									</span>
									<Link
										to="/learn/$slug"
										params={{ slug: primaryCourse.slug }}
										className="inline-flex min-h-11 items-center gap-2 rounded-full bg-canvas px-6 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
									>
										<Play className="size-4 fill-current" />
										<span>Resume Lesson</span>
									</Link>
								</div>
							</div>
						</div>
					</section>
				)}

				{/* My Enrolled Cohorts & Courses + Side Panel */}
				<div className="grid gap-8 lg:grid-cols-12">
					<div className="space-y-5 lg:col-span-8">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<h2 className="font-heading text-xl font-bold text-ink">
								My Enrolled Courses
							</h2>
							<div className="inline-flex rounded-full border border-border-subtle bg-canvas p-1 text-xs font-semibold">
								{(
									[
										{ id: "all", label: "All" },
										{ id: "in_progress", label: "In Progress" },
										{ id: "upcoming", label: "Upcoming" },
									] as const
								).map((t) => (
									<button
										key={t.id}
										type="button"
										onClick={() => setFilter(t.id)}
										className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
											filter === t.id
												? "bg-[#160b24] text-white"
												: "text-ink-muted hover:text-ink"
										}`}
									>
										{t.label}
									</button>
								))}
							</div>
						</div>

						<div className="grid gap-5 sm:grid-cols-2">
							{visibleCourses.map((course) => (
								<article
									key={course.slug}
									className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-canvas transition-all hover:border-purple-brand/40 hover:shadow-md"
								>
									<div className="relative aspect-16/10 bg-subtle">
										<img
											src={course.image}
											alt={course.title}
											className="h-full w-full object-cover"
										/>
										<span className="absolute left-3 top-3 rounded-full bg-canvas/95 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-purple-deep">
											{course.cohortDuration}
										</span>
									</div>
									<div className="flex flex-1 flex-col p-5">
										<p className="text-xs font-semibold text-purple-brand">
											{course.cohortName}
										</p>
										<h3 className="mt-1 font-heading text-lg font-bold leading-snug text-ink">
											{course.title}
										</h3>
										<p className="mt-1 text-xs text-ink-muted">
											{course.instructor}
										</p>

										<div className="mt-4 space-y-1.5">
											<div className="flex justify-between text-[11px]">
												<span className="font-semibold text-ink">
													{course.progressPercent}% complete
												</span>
												<span className="text-ink-muted">
													{course.completedLessons}/{course.totalLessons}{" "}
													lessons
												</span>
											</div>
											<div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f3eff8]">
												<div
													className="h-full rounded-full bg-purple-deep"
													style={{ width: `${course.progressPercent}%` }}
												/>
											</div>
										</div>

										<div className="mt-auto flex items-center justify-between gap-2 pt-5">
											<span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
												<Calendar className="size-3.5" />
												{course.nextReleaseLabel}
											</span>
											<Link
												to="/learn/$slug"
												params={{ slug: course.slug }}
												className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#160b24] px-4 text-xs font-semibold text-white hover:bg-purple-brand"
											>
												<BookOpen className="size-3.5" />
												<span>Open Course</span>
											</Link>
										</div>
									</div>
								</article>
							))}
						</div>
					</div>

					{/* Side Column: Certificates & Announcements */}
					<div className="space-y-6 lg:col-span-4">
						<section className="rounded-2xl border border-border-subtle bg-canvas p-6">
							<div className="flex items-center gap-3">
								<div className="flex size-10 items-center justify-center rounded-xl bg-[#f3eff8] text-purple-deep">
									<Award className="size-5" />
								</div>
								<div>
									<h3 className="font-heading text-base font-bold text-ink">
										Verified Certificates
									</h3>
									<p className="text-xs text-ink-muted">
										Auto-issued at 85% completion
									</p>
								</div>
							</div>
							<p className="mt-4 text-xs leading-relaxed text-ink-secondary">
								Complete your required lessons in{" "}
								<strong>Luxury Wedding Planning &amp; Event Direction</strong>{" "}
								to unlock your private PDF certificate.
							</p>
							<Link
								to="/learn/$slug"
								params={{ slug: "luxury-wedding-planning-mastery" }}
								className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-purple-brand hover:underline"
							>
								<span>View completion progress</span>
								<ArrowRight className="size-3.5" />
							</Link>
						</section>

						<section className="rounded-2xl border border-border-subtle bg-canvas p-6">
							<div className="flex items-center justify-between">
								<h3 className="font-heading text-base font-bold text-ink">
									Cohort Updates
								</h3>
								<Link
									to="/notifications"
									className="text-xs font-semibold text-purple-brand hover:underline"
								>
									Open Inbox
								</Link>
							</div>
							<div className="mt-4 space-y-3">
								<Link
									to="/notifications"
									className="block rounded-xl border border-purple-brand/20 bg-[#f7f4fb] p-3.5 transition-colors hover:border-purple-deep"
								>
									<p className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
										<CheckCircle2 className="size-3.5 text-purple-brand" />
										Module 1 Lessons Unlocked
									</p>
									<p className="mt-1 text-xs text-ink-secondary">
										Consultation Architecture &amp; Client Briefing is live.
									</p>
								</Link>
							</div>
						</section>
					</div>
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/dashboard")({
	component: LearnerDashboardPage,
});
