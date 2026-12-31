import { Button, toast } from "@nachee/ui";
import { NacheeVideoPlayer } from "@nachee/video-player";
import {
	createFileRoute,
	Link,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	Award,
	CheckCircle2,
	ChevronDown,
	ClipboardList,
	FileText,
	Film,
	Layers,
	Lock,
	PlayCircle,
	ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCoursesCatalog } from "@/lib/courses-catalog";
import { useEnrollmentStore } from "@/stores/enrollment-store";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import { type CatalogLesson, countLessons } from "../../data/catalog";

interface FlatLessonRef {
	lesson: CatalogLesson;
	moduleId: string;
	moduleTitle: string;
	moduleIndex: number;
	lessonIndex: number;
}

function LearnCoursePage() {
	const { slug } = Route.useParams();
	const navigate = useNavigate();
	const { learner } = useLearnerAuthStore();
	const { cohorts, courses } = useCoursesCatalog();
	const isEnrolledInCohort = useEnrollmentStore((s) => s.isEnrolledInCohort);
	const getCourseProgress = useEnrollmentStore((s) => s.getCourseProgress);
	const markLessonCompleteStore = useEnrollmentStore(
		(s) => s.markLessonComplete,
	);
	const setLastWatchedLesson = useEnrollmentStore(
		(s) => s.setLastWatchedLesson,
	);
	const hydrateEnrollments = useEnrollmentStore((s) => s.hydrateEnrollments);

	const searchStr = useRouterState({
		select: (state) => state.location.searchStr,
	});
	const requestedLessonId = new URLSearchParams(searchStr).get("lesson");

	const [mobileSyllabusOpen, setMobileSyllabusOpen] = useState(false);

	useEffect(() => {
		if (learner?.id) {
			void hydrateEnrollments(learner.id);
		}
	}, [learner?.id, hydrateEnrollments]);

	const course = courses.find((c) => c.slug === slug);
	const parentCohort = course
		? cohorts.find((ch) => ch.slug === course.cohortSlug)
		: undefined;

	const flatLessons = useMemo<FlatLessonRef[]>(() => {
		if (!course) return [];
		const list: FlatLessonRef[] = [];
		course.modules.forEach((mod, mIdx) => {
			mod.lessons.forEach((lesson, lIdx) => {
				list.push({
					lesson,
					moduleId: mod.id,
					moduleTitle: mod.title,
					moduleIndex: mIdx,
					lessonIndex: lIdx,
				});
			});
		});
		return list;
	}, [course]);

	const enrolled = parentCohort
		? isEnrolledInCohort(learner?.id, parentCohort.slug)
		: false;
	const progress = getCourseProgress(learner?.id, slug);
	const totalLessons = course ? countLessons(course.modules) : 0;

	const initialLessonId =
		(requestedLessonId &&
		flatLessons.some((f) => f.lesson.id === requestedLessonId)
			? requestedLessonId
			: null) ??
		(progress.lastLessonId &&
		flatLessons.some((f) => f.lesson.id === progress.lastLessonId)
			? progress.lastLessonId
			: null) ??
		flatLessons[0]?.lesson.id ??
		"";

	const [activeLessonId, setActiveLessonId] = useState(initialLessonId);

	// Keep activeLessonId synced when navigating between courses or ?lesson= params
	useEffect(() => {
		if (
			requestedLessonId &&
			flatLessons.some((f) => f.lesson.id === requestedLessonId)
		) {
			setActiveLessonId(requestedLessonId);
		} else if (!flatLessons.some((f) => f.lesson.id === activeLessonId)) {
			setActiveLessonId(initialLessonId);
		}
	}, [requestedLessonId, flatLessons, activeLessonId, initialLessonId]);

	const activeRef =
		flatLessons.find((f) => f.lesson.id === activeLessonId) ?? flatLessons[0];

	useEffect(() => {
		if (learner?.id && enrolled && course && activeRef) {
			setLastWatchedLesson(learner.id, course.slug, activeRef.lesson.id);
		}
	}, [learner?.id, enrolled, course, activeRef, setLastWatchedLesson]);

	if (!course) {
		return (
			<div className="flex min-h-svh flex-col items-center justify-center bg-[#12091C] px-4 text-center text-white">
				<h1 className="font-heading text-2xl font-bold">Course Not Found</h1>
				<p className="mt-2 max-w-md text-sm text-white/70">
					We couldn&apos;t locate this course curriculum. Return to My Learning
					or browse open cohorts.
				</p>
				<div className="mt-6 flex flex-wrap gap-3">
					<Link
						to="/dashboard"
						className="inline-flex min-h-11 items-center rounded-full bg-pink-brand px-6 text-sm font-semibold text-[#160b24]"
					>
						Back to My Learning
					</Link>
					<Link
						to="/courses"
						className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-6 text-sm font-semibold text-white"
					>
						Browse Cohorts
					</Link>
				</div>
			</div>
		);
	}

	const canViewActiveLesson =
		enrolled || Boolean(activeRef?.lesson.isFreePreview);

	// Guard: Locked screen if not enrolled and not a free preview lesson
	if (!canViewActiveLesson) {
		const targetCohortSlug = parentCohort?.slug ?? course.cohortSlug;
		return (
			<div className="flex min-h-svh flex-col items-center justify-center bg-[#12091C] px-4 py-16 text-white">
				<div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#1B0D2B] p-8 text-center shadow-2xl">
					<div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-pink-brand/15 text-pink-brand">
						<Lock className="size-7" />
					</div>
					<p className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-brand">
						Enrollment Required
					</p>
					<h1 className="mt-1 font-heading text-2xl font-bold text-white">
						{course.title}
					</h1>
					<p className="mt-2 text-sm leading-relaxed text-white/75">
						{learner
							? `Enroll in ${parentCohort?.name ?? "this cohort"} to unlock all ${totalLessons} private 720p HD lessons, studio worksheets, and your verified completion certificate.`
							: "Sign in and enroll in this cohort to unlock all private 720p HD lessons and studio worksheets."}
					</p>

					<div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
						<Link
							to="/cohorts/$slug"
							params={{ slug: targetCohortSlug }}
							className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-pink-brand px-6 text-sm font-bold text-[#160b24] transition-colors hover:bg-white"
						>
							<span>View Cohort &amp; Enroll</span>
							<ArrowRight className="size-4" />
						</Link>
						<Link
							to={learner ? "/dashboard" : "/courses"}
							className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 px-6 text-sm font-semibold text-white hover:bg-white/10"
						>
							{learner ? "Back to My Learning" : "Browse Cohorts"}
						</Link>
					</div>
				</div>
			</div>
		);
	}

	const activeIdx = activeRef
		? flatLessons.findIndex((f) => f.lesson.id === activeRef.lesson.id)
		: 0;
	const nextLessonRef =
		activeIdx >= 0 && activeIdx < flatLessons.length - 1
			? flatLessons[activeIdx + 1]
			: null;

	const progressPct =
		totalLessons > 0
			? Math.round((progress.completedLessonIds.length / totalLessons) * 100)
			: 0;

	function handleSelectLesson(target: FlatLessonRef) {
		if (!enrolled && !target.lesson.isFreePreview) {
			toast.info("Enroll in this cohort to unlock this lesson.");
			return;
		}
		setActiveLessonId(target.lesson.id);
		setMobileSyllabusOpen(false);
		void navigate({
			to: "/learn/$slug",
			params: { slug },
			replace: true,
			search: { lesson: target.lesson.id } as Record<string, string>,
		});
	}

	function handleMarkComplete(lessonId: string) {
		if (!learner?.id || !enrolled || !course) return;
		const { newlyIssuedCertificateCode } = markLessonCompleteStore(
			learner.id,
			course.slug,
			lessonId,
			totalLessons,
		);
		if (newlyIssuedCertificateCode) {
			toast.success(
				`Course completed! Verified certificate ${newlyIssuedCertificateCode} issued.`,
			);
		} else {
			toast.success("Lesson marked complete.");
		}
	}

	const renderCurriculumModules = () => (
		<div className="space-y-4">
			{course.modules.map((mod, mIdx) => (
				<div
					key={mod.id}
					className="overflow-hidden rounded-xl border border-white/10 bg-[#160B24]"
				>
					<div className="border-b border-white/10 bg-white/5 px-4 py-3">
						<p className="font-mono text-[10px] uppercase tracking-wider text-pink-brand">
							{mod.releaseLabel}
						</p>
						<h4 className="mt-0.5 text-xs font-bold text-white">{mod.title}</h4>
					</div>
					<ul className="divide-y divide-white/5">
						{mod.lessons.map((lesson, lIdx) => {
							const isActive = lesson.id === activeRef?.lesson.id;
							const isDone = progress.completedLessonIds.includes(lesson.id);
							const isLocked = !enrolled && !lesson.isFreePreview;
							const Icon =
								lesson.type === "video"
									? Film
									: lesson.type === "reading"
										? FileText
										: ClipboardList;

							return (
								<li key={lesson.id}>
									<button
										type="button"
										onClick={() =>
											handleSelectLesson({
												lesson,
												moduleId: mod.id,
												moduleTitle: mod.title,
												moduleIndex: mIdx,
												lessonIndex: lIdx,
											})
										}
										className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors ${
											isActive
												? "bg-purple-deep/50 text-white"
												: isLocked
													? "text-white/45 hover:bg-white/5"
													: "text-white/80 hover:bg-white/5 hover:text-white"
										}`}
									>
										<span className="mt-0.5 shrink-0">
											{isDone ? (
												<CheckCircle2 className="size-4 text-emerald-400" />
											) : isLocked ? (
												<Lock className="size-4 text-white/40" />
											) : isActive ? (
												<PlayCircle className="size-4 text-pink-brand" />
											) : (
												<Icon className="size-4 text-white/55" />
											)}
										</span>
										<span className="min-w-0 flex-1">
											<span className="block text-xs font-semibold leading-snug">
												{mIdx + 1}.{lIdx + 1} {lesson.title}
											</span>
											<span className="mt-0.5 block font-mono text-[10px] text-white/50">
												{lesson.durationMinutes}m
												{!enrolled && lesson.isFreePreview
													? " · Free Preview"
													: ""}
											</span>
										</span>
									</button>
								</li>
							);
						})}
					</ul>
				</div>
			))}
		</div>
	);

	return (
		<div className="min-h-svh bg-[#12091C] text-white">
			{/* Top Dynamic Classroom Bar */}
			<header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#160B24]/95 px-4 py-2 backdrop-blur-md sm:min-h-16 sm:px-6">
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<Link
						to={enrolled ? "/dashboard" : "/cohorts/$slug"}
						params={
							enrolled ? {} : { slug: parentCohort?.slug ?? course.cohortSlug }
						}
						className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/85 hover:border-pink-brand hover:text-pink-brand"
					>
						<ArrowLeft className="size-3.5" />
						<span className="hidden sm:inline">
							{enrolled ? "My Learning" : "Cohort Details"}
						</span>
					</Link>
					<div className="min-w-0">
						<h1 className="truncate font-heading text-sm font-bold text-white sm:text-base">
							{course.title}
						</h1>
						<p className="truncate text-[11px] text-white/60">
							{parentCohort?.name ?? "Nachee Cohort"} · Pinned v1
						</p>
					</div>
				</div>

				{enrolled ? (
					<div className="flex shrink-0 items-center gap-3">
						<span className="font-mono text-xs text-pink-brand">
							{progressPct}%
						</span>
						<div className="hidden h-2 w-28 overflow-hidden rounded-full bg-white/15 sm:block">
							<div
								className="h-full bg-pink-brand transition-all"
								style={{ width: `${progressPct}%` }}
							/>
						</div>
					</div>
				) : (
					<Link
						to="/cohorts/$slug"
						params={{ slug: parentCohort?.slug ?? course.cohortSlug }}
						className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-pink-brand px-4 text-xs font-bold text-[#160b24] hover:bg-white"
					>
						<span>Enroll to Unlock All</span>
						<ArrowRight className="size-3.5" />
					</Link>
				)}
			</header>

			{/* Free Preview Banner when browsing a preview lesson without enrollment */}
			{!enrolled && (
				<div className="border-b border-pink-brand/20 bg-pink-brand/10 px-4 py-2.5 text-center text-xs text-pink-brand">
					You are watching a <strong>Free Preview</strong> lesson. Enroll in{" "}
					{parentCohort?.name ?? "this cohort"} to unlock all {totalLessons}{" "}
					lessons and your verified certificate.
				</div>
			)}

			<div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-12 lg:py-6">
				{/* Main Video Player & Lesson Workspace */}
				<div className="min-w-0 space-y-5 lg:col-span-8">
					{activeRef && (
						<>
							<NacheeVideoPlayer
								key={`${course.slug}-${activeRef.lesson.id}`}
								title={activeRef.lesson.title}
								streamUrl={activeRef.lesson.previewVideoUrl ?? ""}
								posterUrl={activeRef.lesson.posterUrl ?? course.image}
								captionsUrl={activeRef.lesson.captionsUrl}
								watermarkText={`${learner?.email ?? "preview@nachee.events"} · ${new Date().toISOString().slice(0, 10)}`}
								renditions={[
									{ code: "720p_mvp", height: 720, label: "720p HD" },
								]}
								chapters={[
									{
										id: `${activeRef.lesson.id}-start`,
										title: activeRef.lesson.title,
										startSeconds: 0,
									},
								]}
								onBatchedProgress={(payload) => {
									if (payload.completed) {
										handleMarkComplete(activeRef.lesson.id);
									}
								}}
							/>

							{/* Mobile Collapsible Curriculum Sheet Trigger */}
							<div className="lg:hidden">
								<button
									type="button"
									onClick={() => setMobileSyllabusOpen((v) => !v)}
									aria-expanded={mobileSyllabusOpen}
									className="flex min-h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-[#1B0D2B] px-4 text-sm font-semibold text-white"
								>
									<span className="inline-flex items-center gap-2">
										<Layers className="size-4 text-pink-brand" />
										<span>
											Course Curriculum ({progress.completedLessonIds.length}/
											{totalLessons})
										</span>
									</span>
									<ChevronDown
										className={`size-4 text-pink-brand transition-transform ${
											mobileSyllabusOpen ? "rotate-180" : ""
										}`}
									/>
								</button>
								{mobileSyllabusOpen && (
									<div className="mt-3">{renderCurriculumModules()}</div>
								)}
							</div>

							{/* Active Lesson Details & Action Bar */}
							<div className="rounded-2xl border border-white/10 bg-[#1B0D2B] p-5 sm:p-6">
								<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
									<div className="space-y-1.5">
										<p className="font-mono text-[11px] uppercase tracking-wider text-pink-brand">
											{activeRef.moduleTitle}
										</p>
										<h2 className="font-heading text-xl font-bold text-white">
											{activeRef.moduleIndex + 1}.{activeRef.lessonIndex + 1}{" "}
											{activeRef.lesson.title}
										</h2>
										<p className="text-sm leading-relaxed text-white/75">
											{activeRef.lesson.summary}
										</p>
									</div>

									{enrolled && (
										<div className="flex shrink-0 flex-wrap gap-2">
											<Button
												type="button"
												variant="deep"
												onClick={() => handleMarkComplete(activeRef.lesson.id)}
												className="border border-pink-brand/40"
											>
												<CheckCircle2 className="mr-1.5 size-4" />
												{progress.completedLessonIds.includes(
													activeRef.lesson.id,
												)
													? "Completed"
													: "Mark Complete"}
											</Button>
											{nextLessonRef && (
												<Button
													type="button"
													variant="outline"
													onClick={() => handleSelectLesson(nextLessonRef)}
													className="border-white/20 bg-white/5 text-white hover:bg-white/15"
												>
													<span>Next Lesson</span>
													<ArrowRight className="ml-1.5 size-4" />
												</Button>
											)}
										</div>
									)}
								</div>
							</div>
						</>
					)}

					{/* Verified Completion Certificate Card */}
					{enrolled && (
						<div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#1B0D2B] p-5 sm:flex-row sm:items-center">
							<div className="flex items-start gap-3">
								<span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-brand/15 text-pink-brand">
									<Award className="size-5" />
								</span>
								<div>
									<h3 className="font-heading text-base font-bold text-white">
										Verified Completion Certificate
									</h3>
									{progress.certificateCode ? (
										<p className="mt-0.5 text-xs text-emerald-300">
											Issued! Verification code:{" "}
											<span className="font-mono font-bold">
												{progress.certificateCode}
											</span>
										</p>
									) : (
										<p className="mt-0.5 text-xs text-white/65">
											Complete at least 80% of required lessons ({progressPct}%
											so far) to unlock your verified PDF certificate.
										</p>
									)}
								</div>
							</div>
							<span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] text-white/80">
								<ShieldCheck className="size-3.5 text-pink-brand" />
								{progress.certificateCode ? "Verified" : "Auto-Issued"}
							</span>
						</div>
					)}
				</div>

				{/* Desktop Modules -> Lessons Sidebar */}
				<aside className="hidden lg:col-span-4 lg:block">
					<div className="sticky top-22 space-y-4">
						<div className="flex items-center justify-between">
							<h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white/85">
								Course Curriculum
							</h3>
							<span className="font-mono text-xs text-pink-brand">
								{progress.completedLessonIds.length}/{totalLessons} done
							</span>
						</div>
						{renderCurriculumModules()}
					</div>
				</aside>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/learn/$slug")({
	component: LearnCoursePage,
});
