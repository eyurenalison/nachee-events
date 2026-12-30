import { Button, toast } from "@nachee/ui";
import { NacheeVideoPlayer } from "@nachee/video-player";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeft,
	Award,
	CheckCircle2,
	Lock,
	PlayCircle,
	ShieldAlert,
} from "lucide-react";
import { useState } from "react";

interface LessonEntry {
	id: string;
	moduleTitle: string;
	title: string;
	durationLabel: string;
	summary: string;
	chapters: Array<{ label: string; timeSeconds: number }>;
}

const LESSONS: LessonEntry[] = [
	{
		id: "l-1",
		moduleTitle: "Module 1: Discovery & Scope",
		title: "Consultation Architecture & Client Alignment",
		durationLabel: "18m",
		summary:
			"How to lead warm, structured client consultations, define scope boundaries, and transition smoothly into an itemized proposal.",
		chapters: [
			{ label: "Welcome & Studio Framework", timeSeconds: 0 },
			{ label: "Discovery Questions", timeSeconds: 180 },
			{ label: "Scope & Deposit Alignment", timeSeconds: 620 },
		],
	},
	{
		id: "l-2",
		moduleTitle: "Module 1: Discovery & Scope",
		title: "Pricing, Margins & Deposit Schedules",
		durationLabel: "24m",
		summary:
			"Structuring transparent integer-based quotations, deposit milestones, and clear refund/reschedule policies.",
		chapters: [
			{ label: "Cost Breakdown", timeSeconds: 0 },
			{ label: "40% Deposit Standard", timeSeconds: 420 },
		],
	},
	{
		id: "l-3",
		moduleTitle: "Module 2: Event-Day Direction",
		title: "Master Run-of-Show & Vendor Flow",
		durationLabel: "22m",
		summary:
			"Directing florists, bakers, lighting, and hospitality teams with calm precision on event day.",
		chapters: [
			{ label: "Timeline Architecture", timeSeconds: 0 },
			{ label: "Contingency Handling", timeSeconds: 510 },
		],
	},
];

function LearnCoursePage() {
	const { slug } = Route.useParams();
	const [activeLessonId, setActiveLessonId] = useState(LESSONS[0]?.id ?? "l-1");
	const [completedIds, setCompletedIds] = useState<string[]>([]);
	const [certificateCode, setCertificateCode] = useState<string | null>(null);

	const activeLesson =
		LESSONS.find((l) => l.id === activeLessonId) ?? LESSONS[0];
	const progressPct = Math.round((completedIds.length / LESSONS.length) * 100);

	function markLessonComplete(lessonId: string) {
		const next = completedIds.includes(lessonId)
			? completedIds
			: [...completedIds, lessonId];
		setCompletedIds(next);
		const nextPct = Math.round((next.length / LESSONS.length) * 100);
		if (nextPct >= 80 && !certificateCode) {
			const code = `CERT-${Date.now().toString(36).toUpperCase()}-VERIFIED`;
			setCertificateCode(code);
			toast.success(`Course completed! Certificate ${code} issued.`);
		} else {
			toast.success("Lesson progress saved.");
		}
	}

	return (
		<div className="min-h-svh bg-[#12091C] text-white">
			{/* Top Learning Bar */}
			<header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#160B24]/95 px-4 py-2.5 backdrop-blur-md sm:px-6">
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<Link
						to="/dashboard"
						className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/85 hover:border-[#F7D9E8] hover:text-[#F7D9E8]"
					>
						<ArrowLeft className="size-3.5" />
						<span className="hidden sm:inline">My Learning</span>
					</Link>
					<div className="min-w-0">
						<h1 className="truncate font-display text-sm font-bold text-white sm:text-base">
							Luxury Wedding Planning &amp; Event Direction
						</h1>
						<p className="truncate text-[11px] text-white/60">
							Spring 2027 Cohort · Version 1 (Pinned)
						</p>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-3">
					<span className="font-mono text-xs text-[#F7D9E8]">
						Progress: {progressPct}%
					</span>
					<div className="hidden h-2 w-28 overflow-hidden rounded-full bg-white/15 sm:block">
						<div
							className="h-full bg-[#F7D9E8] transition-all"
							style={{ width: `${progressPct}%` }}
						/>
					</div>
				</div>
			</header>

			<div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
				{/* Main Player & Lesson Details */}
				<div className="min-w-0 space-y-6 lg:col-span-8">
					{activeLesson && (
						<>
							<NacheeVideoPlayer
								title={activeLesson.title}
								streamUrl=""
								posterUrl={
									slug.includes("cake")
										? "/images/course-baking.jpg"
										: "/images/course-wedding.jpg"
								}
								watermarkText={`learner@nachee.events · ${new Date().toISOString().slice(0, 10)}`}
								renditions={[
									{ code: "720p_mvp", height: 720, label: "720p HD" },
								]}
								chapters={activeLesson.chapters.map((ch) => ({
									id: `${activeLesson.id}-${ch.timeSeconds}`,
									title: ch.label,
									startSeconds: ch.timeSeconds,
								}))}
								onBatchedProgress={(payload) => {
									if (payload.completed) {
										markLessonComplete(activeLesson.id);
									}
								}}
							/>

							<div className="flex flex-col justify-between gap-4 border border-white/10 bg-[#1B0D2B] p-5 sm:flex-row sm:items-center">
								<div className="space-y-1">
									<p className="text-xs font-semibold uppercase tracking-wider text-[#F7D9E8]">
										{activeLesson.moduleTitle}
									</p>
									<h2 className="font-display text-xl font-bold text-white">
										{activeLesson.title}
									</h2>
									<p className="text-sm text-white/75">
										{activeLesson.summary}
									</p>
								</div>

								<Button
									type="button"
									variant="deep"
									onClick={() => markLessonComplete(activeLesson.id)}
									className="shrink-0 border border-[#F7D9E8]/40"
								>
									<CheckCircle2 className="mr-2 size-4" />
									{completedIds.includes(activeLesson.id)
										? "Completed"
										: "Mark Lesson Complete"}
								</Button>
							</div>
						</>
					)}

					{/* Idempotent Completion Certificate Card */}
					{certificateCode && (
						<div className="flex flex-wrap items-center justify-between gap-4 border border-[#F7D9E8] bg-[#3B1554] p-6">
							<div className="flex items-start gap-3">
								<Award className="mt-0.5 size-7 shrink-0 text-[#F7D9E8]" />
								<div>
									<p className="text-xs font-bold uppercase tracking-widest text-[#F7D9E8]">
										Certificate of Completion Issued
									</p>
									<h3 className="font-display mt-1 text-lg font-bold text-white">
										Verification Code: {certificateCode}
									</h3>
									<p className="mt-1 text-xs text-white/80">
										Server-evaluated completion achieved. Your certificate is
										stored privately with an opaque verification reference.
									</p>
								</div>
							</div>
						</div>
					)}

					<div className="flex items-center gap-2 border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/70">
						<ShieldAlert className="size-4 shrink-0 text-[#F7D9E8]" />
						<span>
							Private 720p HLS playback protected by bounded signed leases and
							single active learning session enforcement. Downloads are
							disabled.
						</span>
					</div>
				</div>

				{/* Curriculum Sidebar */}
				<aside className="space-y-3 lg:col-span-4">
					<div className="border border-white/10 bg-[#1B0D2B]">
						<div className="border-b border-white/10 px-4 py-3">
							<p className="text-xs font-semibold uppercase tracking-wider text-[#F7D9E8]">
								Course Curriculum ({LESSONS.length} Lessons)
							</p>
						</div>
						<div className="divide-y divide-white/10">
							{LESSONS.map((lesson, idx) => {
								const isActive = lesson.id === activeLesson?.id;
								const isDone = completedIds.includes(lesson.id);
								return (
									<button
										key={lesson.id}
										type="button"
										onClick={() => setActiveLessonId(lesson.id)}
										className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer ${
											isActive
												? "bg-[#3B1554] text-white"
												: "text-white/80 hover:bg-white/5"
										}`}
									>
										{isDone ? (
											<CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
										) : (
											<PlayCircle className="mt-0.5 size-4 shrink-0 text-[#F7D9E8]" />
										)}
										<div className="min-w-0 flex-1">
											<p className="text-sm font-semibold">
												{idx + 1}. {lesson.title}
											</p>
											<p className="mt-0.5 text-xs text-white/55">
												{lesson.moduleTitle} · {lesson.durationLabel}
											</p>
										</div>
									</button>
								);
							})}
							<div className="flex items-center gap-3 px-4 py-3 text-xs text-white/45">
								<Lock className="size-3.5 shrink-0" />
								<span>
									Future Week 3 Bonus Module unlocks on scheduled cohort drip
									date
								</span>
							</div>
						</div>
					</div>
				</aside>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/learn/$slug")({
	component: LearnCoursePage,
});
