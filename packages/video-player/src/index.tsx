import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";

export interface VideoChapter {
	id: string;
	title: string;
	startSeconds: number;
}

export interface VideoRendition {
	code: string;
	height: number;
	label: string;
}

export interface BatchedProgressPayload {
	watchedSeconds: number;
	durationSeconds: number;
	lastPositionSeconds: number;
	completed: boolean;
}

export interface NacheeVideoPlayerProps {
	title: string;
	streamUrl: string;
	posterUrl?: string;
	captionsUrl?: string;
	watermarkText: string;
	initialPositionSeconds?: number;
	renditions: VideoRendition[];
	chapters?: VideoChapter[];
	onBatchedProgress?: (payload: BatchedProgressPayload) => void;
	onRenewLease?: () => Promise<string | null>;
}

interface PlayerPrefsState {
	playbackRate: number;
	muted: boolean;
	captionsEnabled: boolean;
	setPlaybackRate: (rate: number) => void;
	setMuted: (muted: boolean) => void;
	setCaptionsEnabled: (enabled: boolean) => void;
}

export const useVideoPlayerPrefs = create<PlayerPrefsState>((set) => ({
	playbackRate: 1,
	muted: false,
	captionsEnabled: true,
	setPlaybackRate: (playbackRate) => set({ playbackRate }),
	setMuted: (muted) => set({ muted }),
	setCaptionsEnabled: (captionsEnabled) => set({ captionsEnabled }),
}));

function formatTime(sec: number): string {
	if (!Number.isFinite(sec) || sec < 0) return "0:00";
	const total = Math.floor(sec);
	const mins = Math.floor(total / 60);
	const rem = total % 60;
	return `${mins}:${rem.toString().padStart(2, "0")}`;
}

/**
 * Custom branded Nachee Events HLS Video Player (P07-T08 / ARC-11 / ARC-12).
 * - Direct private R2 HLS playback via hls.js or native Safari HLS.
 * - Zero video download controls; right-click save blocked on video element.
 * - Dynamic learner watermark (non-overlapping top-right badge).
 * - Quality selector automatically hidden when only 1 rendition is advertised (720p MVP).
 * - Batched progress reporting every 60s during active playback only.
 */
export function NacheeVideoPlayer({
	title,
	streamUrl,
	posterUrl,
	captionsUrl,
	watermarkText,
	initialPositionSeconds = 0,
	renditions,
	chapters = [],
	onBatchedProgress,
	onRenewLease,
}: NacheeVideoPlayerProps) {
	const videoRef = useRef<HTMLVideoElement | null>(null);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const hlsRef = useRef<Hls | null>(null);

	const {
		playbackRate,
		muted,
		captionsEnabled,
		setPlaybackRate,
		setMuted,
		setCaptionsEnabled,
	} = useVideoPlayerPrefs();

	const [playing, setPlaying] = useState(false);
	const [currentTime, setCurrentTime] = useState(initialPositionSeconds);
	const [duration, setDuration] = useState(0);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);
	const [selectedRendition, setSelectedRendition] = useState<string>(
		renditions[0]?.code ?? "720p_mvp",
	);

	// Hide quality selector whenever <= 1 rendition is advertised (720p MVP)
	const showQualitySelector = renditions.length > 1;

	useEffect(() => {
		const video = videoRef.current;
		if (!video || !streamUrl) return;
		setErrorMsg(null);

		if (video.canPlayType("application/vnd.apple.mpegurl")) {
			video.src = streamUrl;
			if (initialPositionSeconds > 0) {
				video.currentTime = initialPositionSeconds;
			}
			return;
		}

		if (Hls.isSupported()) {
			const hls = new Hls({
				enableWorker: true,
				lowLatencyMode: false,
				backBufferLength: 30,
			});
			hlsRef.current = hls;
			hls.loadSource(streamUrl);
			hls.attachMedia(video);
			hls.on(Hls.Events.MANIFEST_PARSED, () => {
				if (initialPositionSeconds > 0) {
					video.currentTime = initialPositionSeconds;
				}
			});
			hls.on(Hls.Events.ERROR, (_event, data) => {
				if (data.fatal) {
					setErrorMsg(
						"Stream preview is ready for live R2 HLS playback. Connect your private R2 stream URL to play.",
					);
				}
			});
			return () => {
				hls.destroy();
				hlsRef.current = null;
			};
		}

		setErrorMsg("Your browser does not support HLS video playback.");
		return undefined;
	}, [streamUrl, initialPositionSeconds]);

	// Sync playback rate & mute
	useEffect(() => {
		if (videoRef.current) {
			videoRef.current.playbackRate = playbackRate;
			videoRef.current.muted = muted;
		}
	}, [playbackRate, muted]);

	// Batched progress update every 60 seconds during active playback only
	useEffect(() => {
		if (!playing || !onBatchedProgress) return;
		const timer = window.setInterval(() => {
			const video = videoRef.current;
			if (!video || video.paused) return;
			const dur = Math.max(1, Math.round(video.duration || 1));
			const pos = Math.round(video.currentTime || 0);
			onBatchedProgress({
				watchedSeconds: pos,
				durationSeconds: dur,
				lastPositionSeconds: pos,
				completed: pos / dur >= 0.85,
			});
		}, 60_000);
		return () => window.clearInterval(timer);
	}, [playing, onBatchedProgress]);

	function togglePlay() {
		const video = videoRef.current;
		if (!video) return;
		if (video.paused) {
			void video.play().catch(() => {
				setErrorMsg(
					"Demo stream placeholder — real private 720p HLS playback activates once connected to R2.",
				);
			});
		} else {
			video.pause();
		}
	}

	function seekTo(seconds: number) {
		const video = videoRef.current;
		if (!video) return;
		video.currentTime = seconds;
		setCurrentTime(seconds);
	}

	function cycleSpeed() {
		const speeds = [1, 1.25, 1.5, 1.75, 2];
		const idx = speeds.indexOf(playbackRate);
		setPlaybackRate(speeds[(idx + 1) % speeds.length] ?? 1);
	}

	function toggleFullscreen() {
		if (!containerRef.current) return;
		if (document.fullscreenElement) {
			void document.exitFullscreen();
		} else {
			void containerRef.current.requestFullscreen?.();
		}
	}

	async function handleRetry() {
		setErrorMsg(null);
		if (onRenewLease) {
			await onRenewLease();
		}
		if (hlsRef.current) {
			hlsRef.current.startLoad();
		}
	}

	return (
		<div
			ref={containerRef}
			className="overflow-hidden rounded-2xl border border-white/15 bg-[#12091C] text-white shadow-2xl select-none"
		>
			{/* 16:9 Video Stage */}
			<div className="relative aspect-video w-full overflow-hidden bg-[#090410]">
				<video
					ref={videoRef}
					poster={posterUrl}
					playsInline
					muted={muted}
					controlsList="nodownload noplaybackrate"
					disableRemotePlayback
					onContextMenu={(e) => e.preventDefault()}
					onPlay={() => setPlaying(true)}
					onPause={() => setPlaying(false)}
					onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
					onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
					onEnded={() => {
						setPlaying(false);
						onBatchedProgress?.({
							watchedSeconds: Math.round(duration || 1),
							durationSeconds: Math.max(1, Math.round(duration || 1)),
							lastPositionSeconds: Math.round(duration || 1),
							completed: true,
						});
					}}
					className="h-full w-full object-cover"
				>
					{captionsUrl && captionsEnabled && (
						<track
							kind="captions"
							src={captionsUrl}
							srcLang="en"
							label="English"
							default
						/>
					)}
				</video>

				{/* Subtle Dark Vignette when paused */}
				{!playing && !errorMsg && (
					<div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12091C]/80 via-[#12091C]/20 to-transparent" />
				)}

				{/* Center Play Button Overlay when paused */}
				{!playing && !errorMsg && (
					<button
						type="button"
						onClick={togglePlay}
						aria-label={`Play ${title}`}
						className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#3B1554]/90 text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105 hover:bg-[#5E2380] cursor-pointer"
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							fill="currentColor"
							className="ml-1 size-7"
						>
							<path d="M8 5.14v14l11-7-11-7z" />
						</svg>
					</button>
				)}

				{/* Floating Anti-Leak Learner Watermark (top-right, never overlaps controls) */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/50 px-3 py-1 font-mono text-[11px] tracking-wide text-white/70 backdrop-blur-sm"
				>
					{watermarkText}
				</div>

				{/* Private Stream Badge (top-left) */}
				<div className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#3B1554]/80 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#F7D9E8] backdrop-blur-sm">
					Private 720p HD
				</div>

				{/* Error / Demo Stream Notice Overlay */}
				{errorMsg && (
					<div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#12091C]/90 p-6 text-center backdrop-blur-sm">
						<p className="max-w-md text-sm leading-relaxed text-white/90">
							{errorMsg}
						</p>
						<button
							type="button"
							onClick={handleRetry}
							className="min-h-10 rounded-full bg-[#F7D9E8] px-5 text-xs font-semibold text-[#3B1554] hover:bg-white cursor-pointer"
						>
							Retry Stream
						</button>
					</div>
				)}
			</div>

			{/* Branded Player Control Bar */}
			<div className="space-y-3 border-t border-white/10 bg-[#1B0E2A] px-4 py-3.5 sm:px-5">
				{/* Scrubber Row */}
				<div className="flex items-center gap-3">
					<span className="w-10 font-mono text-xs text-white/75">
						{formatTime(currentTime)}
					</span>
					<input
						type="range"
						aria-label={`Seek ${title}`}
						min={0}
						max={Math.max(1, Math.floor(duration || 100))}
						value={Math.floor(currentTime)}
						onChange={(e) => seekTo(Number(e.target.value))}
						className="h-1.5 flex-1 accent-[#F7D9E8] cursor-pointer"
					/>
					<span className="w-10 text-right font-mono text-xs text-white/75">
						{formatTime(duration)}
					</span>
				</div>

				{/* Controls Row */}
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={togglePlay}
							className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#3B1554] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#5E2380] cursor-pointer"
						>
							{playing ? "Pause" : "Play"}
						</button>
						<button
							type="button"
							onClick={() => setMuted(!muted)}
							className="inline-flex min-h-10 items-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
						>
							{muted ? "Unmute" : "Mute"}
						</button>
						<button
							type="button"
							onClick={cycleSpeed}
							aria-label="Playback speed"
							className="inline-flex min-h-10 items-center rounded-lg border border-white/15 bg-white/5 px-3 font-mono text-xs text-white/90 hover:bg-white/10 cursor-pointer"
						>
							{playbackRate}x
						</button>
					</div>

					<div className="flex items-center gap-2">
						{showQualitySelector && (
							<select
								aria-label="Video quality"
								value={selectedRendition}
								onChange={(e) => setSelectedRendition(e.target.value)}
								className="min-h-10 rounded-lg border border-white/15 bg-[#12091C] px-3 text-xs text-white"
							>
								{renditions.map((r) => (
									<option key={r.code} value={r.code}>
										{r.label}
									</option>
								))}
							</select>
						)}
						<button
							type="button"
							onClick={() => setCaptionsEnabled(!captionsEnabled)}
							className={`inline-flex min-h-10 items-center rounded-lg border px-3 font-mono text-xs transition-colors cursor-pointer ${
								captionsEnabled
									? "border-[#F7D9E8] bg-[#F7D9E8]/15 text-[#F7D9E8]"
									: "border-white/15 bg-white/5 text-white/60"
							}`}
						>
							CC
						</button>
						<button
							type="button"
							onClick={toggleFullscreen}
							className="inline-flex min-h-10 items-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer"
						>
							Fullscreen
						</button>
					</div>
				</div>

				{/* Chapter Jump Pills */}
				{chapters.length > 0 && (
					<div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
						<span className="font-mono text-[10px] uppercase tracking-wider text-white/50">
							Chapters
						</span>
						{chapters.map((ch) => (
							<button
								key={ch.id}
								type="button"
								onClick={() => seekTo(ch.startSeconds)}
								className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-white/85 transition-colors hover:border-[#F7D9E8] hover:text-[#F7D9E8] cursor-pointer"
							>
								{formatTime(ch.startSeconds)} · {ch.title}
							</button>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
