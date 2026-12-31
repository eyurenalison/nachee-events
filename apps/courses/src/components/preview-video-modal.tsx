import { ArrowRight, CheckCircle2, Film, Play, X } from "lucide-react";
import { useEffect } from "react";
import type { CatalogLesson } from "../data/catalog";

interface PreviewVideoModalProps {
	open: boolean;
	lesson: CatalogLesson | null;
	courseTitle: string;
	cohortName: string;
	posterUrl: string;
	isEnrolled: boolean;
	feeFormatted: string;
	onClose: () => void;
	onPrimaryAction: () => void;
}

export function PreviewVideoModal({
	open,
	lesson,
	courseTitle,
	cohortName,
	posterUrl,
	isEnrolled,
	feeFormatted,
	onClose,
	onPrimaryAction,
}: PreviewVideoModalProps) {
	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, onClose]);

	if (!open || !lesson) return null;

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label={`Free preview: ${lesson.title}`}
			className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0619]/80 p-4 backdrop-blur-sm"
		>
			<button
				type="button"
				aria-label="Close preview"
				onClick={onClose}
				className="absolute inset-0 cursor-default"
			/>

			<div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#160b24] text-white shadow-2xl">
				{/* Modal Top Bar */}
				<div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
					<div className="min-w-0">
						<span className="inline-flex items-center gap-1.5 rounded-full bg-pink-brand/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-pink-brand">
							<Play className="size-3 fill-current" />
							Free Preview · {lesson.durationMinutes}m
						</span>
						<h3 className="mt-1 truncate font-heading text-base font-bold text-white sm:text-lg">
							{lesson.title}
						</h3>
						<p className="truncate text-xs text-white/60">
							{courseTitle} · {cohortName}
						</p>
					</div>
					<button
						type="button"
						onClick={onClose}
						aria-label="Close preview modal"
						className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
					>
						<X className="size-4" />
					</button>
				</div>

				{/* Video Preview Surface */}
				<div className="relative aspect-video w-full bg-black">
					{lesson.previewVideoUrl ? (
						<video
							key={lesson.id}
							src={lesson.previewVideoUrl}
							poster={posterUrl}
							controls
							autoPlay
							playsInline
							controlsList="nodownload"
							onContextMenu={(e) => e.preventDefault()}
							className="h-full w-full object-cover"
						>
							<track kind="captions" label="English" />
						</video>
					) : (
						<div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
							<Film className="size-10 text-pink-brand" />
							<p className="text-sm font-semibold text-white">
								Studio preview clip is being prepared for this lesson.
							</p>
						</div>
					)}
				</div>

				{/* Lesson Summary + Contextual CTA */}
				<div className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center">
					<p className="max-w-lg text-xs leading-relaxed text-white/75">
						{lesson.summary}
					</p>
					<button
						type="button"
						onClick={() => {
							onClose();
							onPrimaryAction();
						}}
						className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-pink-brand px-5 text-xs font-bold text-[#160b24] transition-colors hover:bg-white"
					>
						{isEnrolled ? (
							<>
								<CheckCircle2 className="size-4" />
								<span>Open in Classroom</span>
							</>
						) : (
							<>
								<span>Enroll Now · {feeFormatted}</span>
								<ArrowRight className="size-3.5" />
							</>
						)}
					</button>
				</div>
			</div>
		</div>
	);
}
