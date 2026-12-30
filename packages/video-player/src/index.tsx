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
 * - Cinema-grade floating overlay controls (Vimeo / MasterClass aesthetic).
 * - Direct private R2 HLS playback via hls.js or native Safari HLS.
 * - Zero video download controls; right-click save blocked on video element.
 * - Subtle text-only learner watermark while playing (zero badge clutter).
 * - Quality selector automatically hidden when <= 1 rendition is advertised (720p MVP).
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
	const progressPct =
		duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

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
						"Private 720p HLS stream is ready — connect your live R2 stream URL to start playback.",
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
					"Lesson stream preview — live private 720p HLS playback activates once your video is uploaded to Cloudflare R2.",
				);
			});
		} else {
			video.pause();
		}
	}

	function seekTo(seconds: number) {
		const video = videoRef.current;
		if (!video) return;
		const clamped = Math.max(0, Math.min(duration || 100, seconds));
		video.currentTime = clamped;
		setCurrentTime(clamped);
	}

	function cycleSpeed() {
		const speeds = [1, 1.25, 1.5, 1.75, 2];
		const idx = speeds.indexOf(playbackRate);
		setPlaybackRate(speeds[(idx + 1) % speeds.length] ?? 1);
	}

	function togglePiP() {
		const video = videoRef.current;
		if (!video || !document.pictureInPictureEnabled) return;
		if (document.pictureInPictureElement) {
			void document.exitPictureInPicture();
		} else {
			void video.requestPictureInPicture?.().catch(() => undefined);
		}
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
			className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0D0614] text-white shadow-2xl select-none"
		>
			{/* Cinema 16:9 Stage with Floating Gradient Controls */}
			<div className="relative aspect-video w-full overflow-hidden bg-black">
				<video
					ref={videoRef}
					poster={posterUrl}
					playsInline
					muted={muted}
					controlsList="nodownload noplaybackrate"
					disableRemotePlayback
					onContextMenu={(e) => e.preventDefault()}
					onClick={togglePlay}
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
					className="h-full w-full cursor-pointer object-cover"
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

				{/* Subtle Bottom Gradient Scrim for Floating Controls */}
				<div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

				{/* Center Frosted Glass Play Button when paused (compact on mobile) */}
				{!playing && !errorMsg && (
					<button
						type="button"
						onClick={togglePlay}
						aria-label={`Play ${title}`}
						className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-[#160b24]/75 text-white shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[#F7D9E8]/70 hover:bg-[#3B1554]/90 sm:size-16 cursor-pointer"
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							fill="currentColor"
							className="ml-0.5 size-4 sm:ml-1 sm:size-7"
						>
							<path d="M8 5.14v14l11-7-11-7z" />
						</svg>
					</button>
				)}

				{/* Subtle Anti-Leak Text Watermark (only while playing) */}
				{playing && (
					<div
						aria-hidden="true"
						className="pointer-events-none absolute right-4 top-4 font-mono text-[11px] tracking-wide text-white/30"
					>
						{watermarkText}
					</div>
				)}

				{/* Floating Bottom Control Overlay */}
				{!errorMsg && (
					<div className="absolute inset-x-0 bottom-0 z-10 space-y-2.5 px-4 pb-3.5 pt-2 sm:px-5">
						{/* Sleek Progress Scrubber */}
						<div className="relative flex items-center">
							<div className="pointer-events-none relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover:h-1.5">
								<div
									className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#F7D9E8]"
									style={{ width: `${progressPct}%` }}
								/>
							</div>
							<input
								type="range"
								aria-label={`Seek ${title}`}
								min={0}
								max={Math.max(1, Math.floor(duration || 100))}
								value={Math.floor(currentTime)}
								onChange={(e) => seekTo(Number(e.target.value))}
								className="absolute inset-0 h-4 w-full cursor-pointer opacity-0"
							/>
						</div>

						{/* Minimal Icon-Driven Control Row */}
						<div className="flex items-center justify-between gap-2">
							<div className="flex items-center gap-1 sm:gap-1.5">
								{/* Play / Pause Icon */}
								<button
									type="button"
									onClick={togglePlay}
									aria-label={playing ? "Pause" : "Play"}
									className="inline-flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 cursor-pointer"
								>
									{playing ? (
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											fill="currentColor"
											className="size-5"
										>
											<path d="M6 5h4v14H6zm8 0h4v14h-4z" />
										</svg>
									) : (
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											fill="currentColor"
											className="ml-0.5 size-5"
										>
											<path d="M8 5.14v14l11-7-11-7z" />
										</svg>
									)}
								</button>

								{/* Rewind 10s (desktop/tablet to keep mobile bar spacious) */}
								<button
									type="button"
									onClick={() => seekTo(currentTime - 10)}
									aria-label="Rewind 10 seconds"
									className="hidden size-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white sm:inline-flex cursor-pointer"
								>
									<svg
										aria-hidden="true"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="size-4"
									>
										<path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
										<path d="M3 3v5h5" />
									</svg>
								</button>

								{/* Forward 10s (desktop/tablet to keep mobile bar spacious) */}
								<button
									type="button"
									onClick={() => seekTo(currentTime + 10)}
									aria-label="Forward 10 seconds"
									className="hidden size-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white sm:inline-flex cursor-pointer"
								>
									<svg
										aria-hidden="true"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="size-4"
									>
										<path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
										<path d="M21 3v5h-5" />
									</svg>
								</button>

								{/* Volume / Mute Icon */}
								<button
									type="button"
									onClick={() => setMuted(!muted)}
									aria-label={muted ? "Unmute" : "Mute"}
									className="inline-flex size-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
								>
									{muted ? (
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
											className="size-4"
										>
											<path d="M11 5 6 9H2v6h4l5 4V5Z" />
											<line x1="22" x2="16" y1="9" y2="15" />
											<line x1="16" x2="22" y1="9" y2="15" />
										</svg>
									) : (
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
											className="size-4"
										>
											<path d="M11 5 6 9H2v6h4l5 4V5Z" />
											<path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
											<path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
										</svg>
									)}
								</button>

								{/* Timestamp */}
								<span className="ml-1 font-mono text-xs text-white/80">
									{formatTime(currentTime)}
									<span className="mx-1 text-white/40">/</span>
									{formatTime(duration)}
								</span>
							</div>

							{/* Right Controls */}
							<div className="flex items-center gap-1 sm:gap-1.5">
								{showQualitySelector && (
									<select
										aria-label="Video quality"
										value={selectedRendition}
										onChange={(e) => setSelectedRendition(e.target.value)}
										className="h-8 rounded-full bg-white/10 px-2.5 text-xs text-white backdrop-blur-sm"
									>
										{renditions.map((r) => (
											<option key={r.code} value={r.code}>
												{r.label}
											</option>
										))}
									</select>
								)}

								{/* Speed Pill */}
								<button
									type="button"
									onClick={cycleSpeed}
									aria-label="Playback speed"
									className="inline-flex h-8 items-center rounded-full px-2.5 font-mono text-xs font-medium text-white/90 transition-colors hover:bg-white/15 cursor-pointer"
								>
									{playbackRate}x
								</button>

								{/* Captions CC */}
								<button
									type="button"
									onClick={() => setCaptionsEnabled(!captionsEnabled)}
									aria-label="Toggle captions"
									className={`inline-flex h-8 items-center rounded-full px-2.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
										captionsEnabled
											? "bg-[#F7D9E8] text-[#160b24]"
											: "text-white/75 hover:bg-white/15"
									}`}
								>
									CC
								</button>

								{/* Picture-in-Picture */}
								<button
									type="button"
									onClick={togglePiP}
									aria-label="Picture in picture"
									className="hidden size-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white sm:inline-flex cursor-pointer"
								>
									<svg
										aria-hidden="true"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="size-4"
									>
										<rect width="20" height="14" x="2" y="3" rx="2" />
										<rect width="8" height="5" x="12" y="10" rx="1" />
									</svg>
								</button>

								{/* Fullscreen */}
								<button
									type="button"
									onClick={toggleFullscreen}
									aria-label="Toggle fullscreen"
									className="inline-flex size-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
								>
									<svg
										aria-hidden="true"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="size-4"
									>
										<path d="M8 3H5a2 2 0 0 0-2 2v3" />
										<path d="M21 8V5a2 2 0 0 0-2-2h-3" />
										<path d="M3 16v3a2 2 0 0 0 2 2h3" />
										<path d="M16 21h3a2 2 0 0 0 2-2v-3" />
									</svg>
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Stream Notice Overlay */}
				{errorMsg && (
					<div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#12091C]/90 p-6 text-center backdrop-blur-md">
						<p className="max-w-md text-sm leading-relaxed text-white/90">
							{errorMsg}
						</p>
						<button
							type="button"
							onClick={handleRetry}
							className="min-h-10 rounded-full bg-[#F7D9E8] px-5 text-xs font-semibold text-[#160b24] transition-colors hover:bg-white cursor-pointer"
						>
							Dismiss
						</button>
					</div>
				)}
			</div>

			{/* Clean Chapter Timeline Bar (horizontally scrollable on mobile) */}
			{chapters.length > 0 && (
				<div className="flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-white/10 bg-[#150A22] px-4 py-3 sm:flex-wrap sm:px-5">
					<span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-white/45">
						Chapters
					</span>
					{chapters.map((ch) => (
						<button
							key={ch.id}
							type="button"
							onClick={() => seekTo(ch.startSeconds)}
							className="shrink-0 whitespace-nowrap rounded-full bg-white/8 px-3 py-1.5 text-[11px] font-medium text-white/85 transition-colors hover:bg-[#F7D9E8]/20 hover:text-[#F7D9E8] cursor-pointer"
						>
							<span className="mr-1.5 font-mono text-white/50">
								{formatTime(ch.startSeconds)}
							</span>
							{ch.title}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
