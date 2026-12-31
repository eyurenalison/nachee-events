import { Button, toast } from "@nachee/ui";
import {
	AlertTriangle,
	CheckCircle2,
	CloudUpload,
	Cpu,
	Film,
	Loader2,
	Pause,
	Play,
	RefreshCw,
	ShieldCheck,
	Trash2,
	WifiOff,
	X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { extractVideoMetadata } from "@/lib/video-metadata";

const CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8 MiB per chunk (S3/R2 safe minimum >= 5 MiB)
const CHECKPOINT_STORAGE_PREFIX = "nachee-r2-mp-v1:";

interface UploadCheckpoint {
	assetId: string;
	uploadId: string;
	mode: "r2_live" | "local_sandbox";
	partSizeBytes: number;
	totalParts: number;
	completedParts: CompletedChunk[];
}

function getFileFingerprint(file: File, bucket: string): string {
	return `${CHECKPOINT_STORAGE_PREFIX}${bucket}:${file.name}:${file.size}:${file.lastModified}`;
}

function loadUploadCheckpoint(key: string): UploadCheckpoint | null {
	try {
		const raw = window.sessionStorage.getItem(key);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as UploadCheckpoint;
		if (!parsed?.assetId || !parsed?.uploadId) return null;
		return parsed;
	} catch {
		return null;
	}
}

function saveUploadCheckpoint(key: string, cp: UploadCheckpoint): void {
	try {
		window.sessionStorage.setItem(key, JSON.stringify(cp));
	} catch {
		// Ignore storage quota errors
	}
}

function clearUploadCheckpoint(key: string): void {
	try {
		window.sessionStorage.removeItem(key);
	} catch {
		// Ignore
	}
}

export type UploadTaskPhase =
	| "uploading"
	| "paused"
	| "network_waiting"
	| "finalizing"
	| "ffprobe"
	| "transcoding"
	| "ready"
	| "failed";

export interface CompletedChunk {
	partNumber: number;
	eTag: string;
}

export interface VideoUploadTask {
	localId: string;
	file: File;
	fileName: string;
	mimeType: string;
	sizeBytes: number;
	bucket: "private_source" | "public";
	phase: UploadTaskPhase;
	assetId: string | null;
	uploadId: string | null;
	mode: "r2_live" | "local_sandbox";
	partSizeBytes: number;
	totalParts: number;
	completedParts: CompletedChunk[];
	uploadedBytes: number;
	speedBytesPerSec: number;
	transcodeJobId: string | null;
	transcodeProgress: number;
	transcodeStrategy: string;
	errorMessage: string | null;
	previewUrl: string;
	posterUrl: string | null;
	durationMinutes: number | null;
	startedAtMs: number;
}

interface MultipartInitResponse {
	asset: { id: string; storageKey: string };
	multipart: {
		uploadId: string;
		storageKey: string;
		partSizeBytes: number;
		totalParts: number;
		mode: "r2_live" | "local_sandbox";
	};
}

interface SignPartResponse {
	partNumber: number;
	presignedUrl: string;
	mode: "r2_live" | "local_sandbox";
}

interface CompleteMultipartResponse {
	asset: { id: string; status: string };
	processingJob: { id: string; status: string } | null;
	mode: "r2_live" | "local_sandbox";
}

interface JobStatusResponse {
	job: {
		id: string;
		status: string;
		jobType: string;
		errorMessage?: string | null;
	};
	progressPercent: number;
}

function formatBytes(bytes: number): string {
	if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
	if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MiB`;
	if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KiB`;
	return `${bytes} B`;
}

function formatEta(remainingBytes: number, bytesPerSec: number): string {
	if (bytesPerSec <= 0 || remainingBytes <= 0) return "Calculating…";
	const secs = Math.ceil(remainingBytes / bytesPerSec);
	if (secs < 60) return `${secs}s left`;
	const mins = Math.floor(secs / 60);
	const rem = secs % 60;
	return `${mins}m ${rem}s left`;
}

function formatElapsed(startedAtMs: number, nowMs: number): string {
	const totalSecs = Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
	const mins = Math.floor(totalSecs / 60);
	const secs = totalSecs % 60;
	return `${mins}:${secs.toString().padStart(2, "0")}`;
}

const PIPELINE_STEPS = [
	{ key: "upload", label: "Upload to R2" },
	{ key: "ffprobe", label: "FFprobe Inspect" },
	{ key: "transcoding", label: "720p HLS Encode" },
	{ key: "ready", label: "Ready" },
] as const;

function getStepState(
	phase: UploadTaskPhase,
	stepKey: (typeof PIPELINE_STEPS)[number]["key"],
): "done" | "active" | "pending" | "error" {
	if (phase === "failed") {
		return stepKey === "upload" ? "error" : "pending";
	}
	if (phase === "ready") return "done";

	if (stepKey === "upload") {
		return phase === "uploading" ||
			phase === "paused" ||
			phase === "network_waiting" ||
			phase === "finalizing"
			? "active"
			: "done";
	}
	if (stepKey === "ffprobe") {
		if (phase === "ffprobe") return "active";
		if (phase === "transcoding") return "done";
		return "pending";
	}
	if (stepKey === "transcoding") {
		return phase === "transcoding" ? "active" : "pending";
	}
	return "pending";
}

interface ResumableVideoUploaderProps {
	remainingQuotaBytes: number;
	lockedBucket?: "private_source" | "public";
	compact?: boolean;
	accept?: string;
	multiple?: boolean;
	title?: string;
	subtitle?: string;
	onUploadStarted?: (info: {
		filename: string;
		previewUrl: string;
		sizeBytes: number;
	}) => void;
	onMetadataExtracted?: (meta: {
		posterUrl: string | null;
		durationMinutes: number;
		durationSeconds: number;
	}) => void;
	onVideoReady: (asset: {
		id: string;
		filename: string;
		previewUrl: string;
		posterUrl: string | null;
		durationMinutes: number | null;
		mimeType: string;
		sizeBytes: number;
		transcodeJobId: string | null;
	}) => void;
}

export function ResumableVideoUploader({
	remainingQuotaBytes,
	lockedBucket,
	compact = false,
	accept = "video/*,image/*",
	multiple = true,
	title = "Resumable Video & Media Uploader",
	subtitle,
	onUploadStarted,
	onMetadataExtracted,
	onVideoReady,
}: ResumableVideoUploaderProps) {
	const [bucket, setBucket] = useState<"private_source" | "public">(
		lockedBucket ?? "private_source",
	);
	const [tasks, setTasks] = useState<VideoUploadTask[]>([]);
	const [dragActive, setDragActive] = useState(false);
	const [nowMs, setNowMs] = useState(() => Date.now());
	const [isOffline, setIsOffline] = useState(
		typeof navigator !== "undefined" ? !navigator.onLine : false,
	);

	// 1-second live elapsed timer ONLY while an upload/transcode is actively running
	const hasActiveTask = tasks.some(
		(t) =>
			t.phase === "uploading" ||
			t.phase === "finalizing" ||
			t.phase === "ffprobe" ||
			t.phase === "transcoding",
	);
	useEffect(() => {
		if (!hasActiveTask) return;
		const id = window.setInterval(() => setNowMs(Date.now()), 1000);
		return () => window.clearInterval(id);
	}, [hasActiveTask]);

	// Warn before closing or refreshing the browser tab while chunks are actively transferring
	const hasTransferringTask = tasks.some(
		(t) => t.phase === "uploading" || t.phase === "finalizing",
	);
	useEffect(() => {
		if (!hasTransferringTask) return;
		const handleBeforeUnload = (e: BeforeUnloadEvent) => {
			e.preventDefault();
			e.returnValue = "";
		};
		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [hasTransferringTask]);

	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const activeXhrs = useRef<Map<string, XMLHttpRequest>>(new Map());
	const pausedFlags = useRef<Set<string>>(new Set());
	const cancelledFlags = useRef<Set<string>>(new Set());
	const tasksRef = useRef<VideoUploadTask[]>([]);
	tasksRef.current = tasks;

	const updateTask = useCallback(
		(localId: string, updater: (t: VideoUploadTask) => VideoUploadTask) => {
			setTasks((prev) =>
				prev.map((t) => (t.localId === localId ? updater(t) : t)),
			);
		},
		[],
	);

	const uploadSingleChunkToR2 = useCallback(
		(
			localId: string,
			presignedUrl: string,
			chunkBlob: Blob,
			baseCompletedBytes: number,
		): Promise<string> => {
			return new Promise((resolve, reject) => {
				const xhr = new XMLHttpRequest();
				activeXhrs.current.set(localId, xhr);
				const startedAt = performance.now();

				xhr.upload.onprogress = (ev) => {
					if (!ev.lengthComputable) return;
					const elapsedSec = Math.max(
						0.1,
						(performance.now() - startedAt) / 1000,
					);
					const speed = ev.loaded / elapsedSec;
					updateTask(localId, (t) => ({
						...t,
						uploadedBytes: Math.min(
							t.sizeBytes,
							baseCompletedBytes + ev.loaded,
						),
						speedBytesPerSec: speed,
					}));
				};

				xhr.onload = () => {
					activeXhrs.current.delete(localId);
					if (xhr.status >= 200 && xhr.status < 300) {
						const rawEtag =
							xhr.getResponseHeader("ETag") ?? xhr.getResponseHeader("etag");
						if (!rawEtag) {
							reject(new Error("R2_CORS_ETAG_MISSING"));
							return;
						}
						resolve(rawEtag);
					} else if (xhr.status === 403) {
						reject(
							new Error(
								"Upload URL expired or R2 rejected the signature (HTTP 403). Click Retry to sign a fresh chunk.",
							),
						);
					} else {
						reject(new Error(`Chunk upload failed (HTTP ${xhr.status}).`));
					}
				};

				xhr.onerror = () => {
					activeXhrs.current.delete(localId);
					reject(
						new Error(navigator.onLine ? "R2_CORS_OR_NETWORK" : "NETWORK_DROP"),
					);
				};

				xhr.onabort = () => {
					activeXhrs.current.delete(localId);
					reject(new Error("ABORTED"));
				};

				xhr.open("PUT", presignedUrl, true);
				xhr.send(chunkBlob);
			});
		},
		[updateTask],
	);

	const simulateSandboxChunk = useCallback(
		async (
			localId: string,
			chunkSize: number,
			baseCompletedBytes: number,
		): Promise<string> => {
			const steps = 6;
			const stepBytes = Math.ceil(chunkSize / steps);
			for (let s = 1; s <= steps; s++) {
				if (
					pausedFlags.current.has(localId) ||
					cancelledFlags.current.has(localId)
				) {
					throw new Error("ABORTED");
				}
				await new Promise((r) => window.setTimeout(r, 110));
				const loaded = Math.min(chunkSize, s * stepBytes);
				updateTask(localId, (t) => ({
					...t,
					uploadedBytes: Math.min(t.sizeBytes, baseCompletedBytes + loaded),
					speedBytesPerSec: chunkSize / 0.66,
				}));
			}
			return `"sbx-etag-${Date.now().toString(36)}"`;
		},
		[updateTask],
	);

	const runSandboxTranscodePipeline = useCallback(
		async (localId: string) => {
			// Stage 2: FFprobe Inspection
			updateTask(localId, (t) => ({
				...t,
				phase: "ffprobe",
				transcodeProgress: 20,
				transcodeStrategy: "Inspecting codec, resolution & audio via FFprobe…",
			}));
			await new Promise((r) => window.setTimeout(r, 900));
			if (cancelledFlags.current.has(localId)) return;

			// Stage 3: Conditional 720p HLS Transcode
			updateTask(localId, (t) => ({
				...t,
				phase: "transcoding",
				transcodeProgress: 42,
				transcodeStrategy: "Cloud Run Job · H.264/AAC 720p HLS Packaging",
			}));

			for (const pct of [58, 74, 89, 100]) {
				await new Promise((r) => window.setTimeout(r, 650));
				if (cancelledFlags.current.has(localId)) return;
				updateTask(localId, (t) => ({
					...t,
					transcodeProgress: pct,
				}));
			}

			const finished = tasksRef.current.find((t) => t.localId === localId);
			updateTask(localId, (t) => ({
				...t,
				phase: "ready",
				transcodeProgress: 100,
				transcodeStrategy: "720p HLS Ready (Private Signed Stream)",
			}));

			if (finished) {
				onVideoReady({
					id: finished.assetId ?? finished.localId,
					filename: finished.fileName,
					previewUrl: finished.previewUrl,
					posterUrl: finished.posterUrl,
					durationMinutes: finished.durationMinutes,
					mimeType: finished.mimeType,
					sizeBytes: finished.sizeBytes,
					transcodeJobId: finished.transcodeJobId,
				});
				toast.success(
					`"${finished.fileName}" uploaded and ready for 720p HLS playback.`,
				);
			}
		},
		[onVideoReady, updateTask],
	);

	const runUploadLoop = useCallback(
		async (localId: string) => {
			pausedFlags.current.delete(localId);
			cancelledFlags.current.delete(localId);

			const current = tasksRef.current.find((t) => t.localId === localId);
			if (!current) return;

			updateTask(localId, (t) => ({
				...t,
				phase: "uploading",
				errorMessage: null,
			}));

			const checkpointKey = getFileFingerprint(current.file, current.bucket);

			// 1. Initialize multipart session if not yet initialized (or restore from sessionStorage checkpoint)
			let assetId = current.assetId;
			let uploadId = current.uploadId;
			let mode = current.mode;
			let partSizeBytes = current.partSizeBytes;
			let totalParts = current.totalParts;
			let restoredParts: CompletedChunk[] = current.completedParts;

			if (!assetId || !uploadId) {
				const saved = loadUploadCheckpoint(checkpointKey);
				if (saved && saved.mode === "r2_live") {
					assetId = saved.assetId;
					uploadId = saved.uploadId;
					mode = saved.mode;
					partSizeBytes = saved.partSizeBytes;
					totalParts = saved.totalParts;
					restoredParts = saved.completedParts;
					toast.info(
						`Resuming "${current.fileName}" from chunk ${restoredParts.length + 1} of ${totalParts}.`,
					);
				} else {
					try {
						const initRes = await apiFetch<MultipartInitResponse>(
							"/v1/admin/media/multipart/init",
							{
								method: "POST",
								body: JSON.stringify({
									fileName: current.fileName,
									mimeType: current.mimeType,
									sizeBytes: current.sizeBytes,
									bucket: current.bucket,
									altText: current.fileName
										.replace(/\.[^.]+$/, "")
										.replace(/[-_]+/g, " "),
								}),
							},
						);
						assetId = initRes.asset.id;
						uploadId = initRes.multipart.uploadId;
						mode = initRes.multipart.mode;
						partSizeBytes = initRes.multipart.partSizeBytes;
						totalParts = initRes.multipart.totalParts;
					} catch (err) {
						const msg =
							err instanceof Error ? err.message : "Failed to start upload";
						updateTask(localId, (t) => ({
							...t,
							phase: "failed",
							speedBytesPerSec: 0,
							errorMessage: msg,
						}));
						toast.error(msg);
						return;
					}
				}

				updateTask(localId, (t) => ({
					...t,
					assetId,
					uploadId,
					mode,
					partSizeBytes,
					totalParts,
					completedParts: restoredParts,
					uploadedBytes: Math.min(
						t.sizeBytes,
						restoredParts.length * partSizeBytes,
					),
				}));
			}

			// 2. Upload remaining 8 MiB chunks sequentially with resume checkpointing
			const completedMap = new Map(
				restoredParts.map((p) => [p.partNumber, p.eTag]),
			);

			for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
				if (completedMap.has(partNumber)) continue;

				if (cancelledFlags.current.has(localId)) return;
				if (pausedFlags.current.has(localId)) {
					updateTask(localId, (t) => ({
						...t,
						phase: "paused",
						speedBytesPerSec: 0,
					}));
					return;
				}

				const start = (partNumber - 1) * partSizeBytes;
				const end = Math.min(current.sizeBytes, start + partSizeBytes);
				const chunkBlob = current.file.slice(start, end);
				const baseCompletedBytes = completedMap.size * partSizeBytes;

				let retries = 0;
				let uploadedEtag: string | null = null;

				while (uploadedEtag === null) {
					if (cancelledFlags.current.has(localId)) return;
					if (pausedFlags.current.has(localId)) {
						updateTask(localId, (t) => ({
							...t,
							phase: "paused",
							speedBytesPerSec: 0,
						}));
						return;
					}

					try {
						if (mode === "r2_live") {
							const signed = await apiFetch<SignPartResponse>(
								`/v1/admin/media/multipart/${assetId}/sign-part`,
								{
									method: "POST",
									body: JSON.stringify({ uploadId, partNumber }),
								},
							);
							uploadedEtag = await uploadSingleChunkToR2(
								localId,
								signed.presignedUrl,
								chunkBlob,
								baseCompletedBytes,
							);
						} else {
							uploadedEtag = await simulateSandboxChunk(
								localId,
								chunkBlob.size,
								baseCompletedBytes,
							);
						}
					} catch (err) {
						const msg = err instanceof Error ? err.message : "Upload failed";
						if (msg === "ABORTED") {
							if (cancelledFlags.current.has(localId)) return;
							updateTask(localId, (t) => ({
								...t,
								phase: "paused",
								speedBytesPerSec: 0,
							}));
							return;
						}

						if (msg === "R2_CORS_ETAG_MISSING") {
							updateTask(localId, (t) => ({
								...t,
								phase: "failed",
								speedBytesPerSec: 0,
								errorMessage:
									'Cloudflare R2 CORS is missing ExposeHeaders: ["ETag"]. Add ETag to your R2 bucket CORS policy, then click Retry.',
							}));
							return;
						}

						retries += 1;
						if (retries <= 3 && navigator.onLine) {
							// Automatic exponential backoff retry for transient network blips
							await new Promise((r) => window.setTimeout(r, retries * 2000));
							continue;
						}

						// Pause in resumable network_waiting state so user never loses progress
						const friendlyError =
							msg === "R2_CORS_OR_NETWORK"
								? "Upload blocked by network or Cloudflare R2 CORS. Confirm your R2 bucket allows PUT from this origin, then click Resume."
								: "Network interrupted. Your uploaded chunks are saved — upload will resume automatically when online or click Resume.";
						updateTask(localId, (t) => ({
							...t,
							phase: "network_waiting",
							speedBytesPerSec: 0,
							errorMessage: friendlyError,
						}));
						return;
					}
				}

				completedMap.set(partNumber, uploadedEtag);
				const updatedParts: CompletedChunk[] = Array.from(
					completedMap.entries(),
				).map(([pn, et]) => ({ partNumber: pn, eTag: et }));

				saveUploadCheckpoint(checkpointKey, {
					assetId,
					uploadId,
					mode,
					partSizeBytes,
					totalParts,
					completedParts: updatedParts,
				});

				updateTask(localId, (t) => ({
					...t,
					completedParts: updatedParts,
					uploadedBytes: Math.min(t.sizeBytes, end),
				}));
			}

			// 3. Finalize multipart upload & trigger transcoding job
			updateTask(localId, (t) => ({
				...t,
				phase: "finalizing",
				uploadedBytes: t.sizeBytes,
				speedBytesPerSec: 0,
			}));

			const finalParts: CompletedChunk[] = Array.from(
				completedMap.entries(),
			).map(([partNumber, eTag]) => ({ partNumber, eTag }));

			let transcodeJobId: string | null = null;
			try {
				const doneRes = await apiFetch<CompleteMultipartResponse>(
					`/v1/admin/media/multipart/${assetId}/complete`,
					{
						method: "POST",
						body: JSON.stringify({
							uploadId,
							parts: finalParts,
						}),
					},
				);
				transcodeJobId = doneRes.processingJob?.id ?? null;
				clearUploadCheckpoint(checkpointKey);
			} catch (err) {
				const msg =
					err instanceof Error
						? err.message
						: "Failed to finalize multipart upload on R2";
				updateTask(localId, (t) => ({
					...t,
					phase: "failed",
					errorMessage: msg,
				}));
				toast.error(msg);
				return;
			}

			updateTask(localId, (t) => ({
				...t,
				transcodeJobId,
			}));

			if (current.mimeType.startsWith("video/")) {
				if (mode === "local_sandbox") {
					await runSandboxTranscodePipeline(localId);
				} else {
					updateTask(localId, (t) => ({
						...t,
						phase: "ffprobe",
						transcodeProgress: 15,
						transcodeStrategy:
							"Queued on Cloud Run · Click Refresh to check live transcode progress",
					}));
					const latest = tasksRef.current.find((t) => t.localId === localId);
					onVideoReady({
						id: assetId,
						filename: current.fileName,
						previewUrl: current.previewUrl,
						posterUrl: latest?.posterUrl ?? current.posterUrl,
						durationMinutes: latest?.durationMinutes ?? current.durationMinutes,
						mimeType: current.mimeType,
						sizeBytes: current.sizeBytes,
						transcodeJobId,
					});
					toast.success(
						`"${current.fileName}" uploaded to R2! FFprobe & 720p HLS transcoding queued.`,
					);
				}
			} else {
				updateTask(localId, (t) => ({
					...t,
					phase: "ready",
					transcodeProgress: 100,
					transcodeStrategy: "Uploaded directly to R2",
				}));
				const latestDone = tasksRef.current.find((t) => t.localId === localId);
				onVideoReady({
					id: assetId,
					filename: current.fileName,
					previewUrl: current.previewUrl,
					posterUrl: latestDone?.posterUrl ?? current.posterUrl,
					durationMinutes:
						latestDone?.durationMinutes ?? current.durationMinutes,
					mimeType: current.mimeType,
					sizeBytes: current.sizeBytes,
					transcodeJobId: null,
				});
			}
		},
		[
			onVideoReady,
			runSandboxTranscodePipeline,
			simulateSandboxChunk,
			updateTask,
			uploadSingleChunkToR2,
		],
	);

	// Auto-resume any network_waiting uploads when the browser reconnects
	useEffect(() => {
		const handleOnline = () => {
			setIsOffline(false);
			for (const task of tasksRef.current) {
				if (task.phase === "network_waiting") {
					toast.info(`Back online — resuming "${task.fileName}"…`);
					void runUploadLoop(task.localId);
				}
			}
		};
		const handleOffline = () => {
			setIsOffline(true);
		};
		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);
		return () => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		};
	}, [runUploadLoop]);

	const handleFilesSelected = (fileList: FileList | null) => {
		if (!fileList || fileList.length === 0) return;
		const newTasks: VideoUploadTask[] = [];
		let projected = 0;

		for (const file of Array.from(fileList)) {
			if (projected + file.size > remainingQuotaBytes) {
				toast.error(
					`"${file.name}" exceeds your remaining 10 GiB R2 free-tier storage cap.`,
				);
				continue;
			}
			projected += file.size;
			const localId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
			const totalParts = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));

			const previewUrl = URL.createObjectURL(file);
			onUploadStarted?.({
				filename: file.name,
				previewUrl,
				sizeBytes: file.size,
			});

			newTasks.push({
				localId,
				file,
				fileName: file.name,
				mimeType: file.type || "video/mp4",
				sizeBytes: file.size,
				bucket,
				phase: "uploading",
				assetId: null,
				uploadId: null,
				mode: "local_sandbox",
				partSizeBytes: CHUNK_SIZE_BYTES,
				totalParts,
				completedParts: [],
				uploadedBytes: 0,
				speedBytesPerSec: 0,
				transcodeJobId: null,
				transcodeProgress: 0,
				transcodeStrategy: "Waiting for upload to finish",
				errorMessage: null,
				previewUrl,
				posterUrl: null,
				durationMinutes: null,
				startedAtMs: Date.now(),
			});

			// Auto-extract crisp poster frame & real duration right from the video file
			if (file.type.startsWith("video/")) {
				void extractVideoMetadata(file).then((meta) => {
					updateTask(localId, (t) => ({
						...t,
						posterUrl: meta.posterDataUrl,
						durationMinutes: meta.durationMinutes,
					}));
					onMetadataExtracted?.({
						posterUrl: meta.posterDataUrl,
						durationMinutes: meta.durationMinutes,
						durationSeconds: meta.durationSeconds,
					});
				});
			}
		}

		if (newTasks.length === 0) return;
		setTasks((prev) => [...newTasks, ...prev]);

		// Start uploading each newly added file right after state commits
		window.setTimeout(() => {
			for (const t of newTasks) {
				void runUploadLoop(t.localId);
			}
		}, 40);
	};

	const handlePause = (localId: string) => {
		pausedFlags.current.add(localId);
		const xhr = activeXhrs.current.get(localId);
		if (xhr) xhr.abort();
		updateTask(localId, (t) => ({
			...t,
			phase: "paused",
			speedBytesPerSec: 0,
		}));
	};

	const handleResume = (localId: string) => {
		void runUploadLoop(localId);
	};

	const handleCancel = async (task: VideoUploadTask) => {
		cancelledFlags.current.add(task.localId);
		const xhr = activeXhrs.current.get(task.localId);
		if (xhr) xhr.abort();

		if (task.assetId && task.uploadId && task.mode === "r2_live") {
			await apiFetch(`/v1/admin/media/multipart/${task.assetId}/abort`, {
				method: "POST",
				body: JSON.stringify({ uploadId: task.uploadId }),
			}).catch(() => undefined);
		}
		clearUploadCheckpoint(getFileFingerprint(task.file, task.bucket));
		setTasks((prev) => prev.filter((t) => t.localId !== task.localId));
		toast.info(`Cancelled upload for "${task.fileName}" and freed R2 parts.`);
	};

	const handleRefreshJobStatus = async (task: VideoUploadTask) => {
		if (!task.transcodeJobId) return;
		try {
			const res = await apiFetch<JobStatusResponse>(
				`/v1/admin/media/jobs/${task.transcodeJobId}/status`,
			);
			const nextPhase: UploadTaskPhase =
				res.job.status === "ready"
					? "ready"
					: res.job.status === "failed"
						? "failed"
						: res.job.status === "processing"
							? "transcoding"
							: "ffprobe";
			updateTask(task.localId, (t) => ({
				...t,
				phase: nextPhase,
				transcodeProgress: res.progressPercent,
				errorMessage: res.job.errorMessage ?? null,
			}));
			toast.success("Transcoding status refreshed.");
		} catch {
			toast.info("Transcoding job is still queued on Cloud Run.");
		}
	};

	return (
		<div className="overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-sm">
			{/* Top Studio Uploader Header */}
			<div
				className={`flex flex-col justify-between gap-3 border-b border-border-subtle bg-editorial/40 sm:flex-row sm:items-center ${
					compact ? "px-4 py-3.5" : "p-5"
				}`}
			>
				<div className="space-y-0.5">
					<div className="flex items-center gap-2">
						<span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-purple-deep text-white">
							<CloudUpload className="size-3.5" />
						</span>
						<h2
							className={`font-heading font-bold text-ink ${
								compact ? "text-sm" : "text-lg"
							}`}
						>
							{title}
						</h2>
					</div>
					<p className="text-xs text-ink-secondary">
						{subtitle ?? (
							<>
								Direct 8 MiB chunked uploads to Cloudflare R2 with{" "}
								<strong className="text-ink">
									Pause, Resume &amp; Automatic Network Recovery
								</strong>{" "}
								plus live FFprobe &amp; 720p HLS transcoding progress.
							</>
						)}
					</p>
				</div>

				{/* Destination Bucket Switcher */}
				{!lockedBucket && (
					<div className="inline-flex shrink-0 rounded-xl border border-border-subtle bg-canvas p-1 text-xs font-semibold">
						<button
							type="button"
							onClick={() => setBucket("private_source")}
							className={`cursor-pointer rounded-lg px-3 py-1.5 transition-colors ${
								bucket === "private_source"
									? "bg-purple-deep text-white"
									: "text-ink-secondary hover:text-ink"
							}`}
						>
							Private Course Video
						</button>
						<button
							type="button"
							onClick={() => setBucket("public")}
							className={`cursor-pointer rounded-lg px-3 py-1.5 transition-colors ${
								bucket === "public"
									? "bg-purple-deep text-white"
									: "text-ink-secondary hover:text-ink"
							}`}
						>
							Public Gallery Media
						</button>
					</div>
				)}
			</div>

			{/* Offline Network Banner */}
			{isOffline && (
				<div className="flex items-center gap-2.5 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs font-medium text-amber-900">
					<WifiOff className="size-4 shrink-0 text-amber-700" />
					<span>
						You appear to be offline. Any active video uploads are safely paused
						and will automatically resume from their last completed 8 MiB chunk
						once your connection returns.
					</span>
				</div>
			)}

			{/* Drag & Drop Zone (hidden in single-file mode while a video is uploading/processing) */}
			<div className="p-5">
				{(multiple || tasks.length === 0) && (
					<button
						type="button"
						onClick={() => fileInputRef.current?.click()}
						onDragOver={(e) => {
							e.preventDefault();
							setDragActive(true);
						}}
						onDragLeave={() => setDragActive(false)}
						onDrop={(e) => {
							e.preventDefault();
							setDragActive(false);
							handleFilesSelected(e.dataTransfer.files);
						}}
						className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
							dragActive
								? "border-purple-deep bg-blush/50"
								: "border-border-subtle bg-editorial/30 hover:border-purple-brand/60 hover:bg-editorial/60"
						}`}
					>
						<span className="inline-flex size-12 items-center justify-center rounded-2xl bg-canvas text-purple-deep shadow-sm ring-1 ring-border-subtle transition-transform group-hover:scale-105">
							<Film className="size-6" />
						</span>
						<p className="mt-3.5 text-sm font-semibold text-ink">
							Drop your course video here, or{" "}
							<span className="text-purple-brand underline underline-offset-2">
								browse from device
							</span>
						</p>
						<p className="mt-1 text-xs text-ink-muted">
							MP4, MOV, WebM, MKV · Uploads in 8 MiB resumable chunks directly
							to{" "}
							<span className="font-mono text-ink-secondary">
								{bucket === "private_source"
									? "nachee-source"
									: "nachee-public"}
							</span>
						</p>
					</button>
				)}

				<input
					ref={fileInputRef}
					type="file"
					accept={accept}
					multiple={multiple}
					className="hidden"
					onChange={(e) => {
						handleFilesSelected(e.target.files);
						e.target.value = "";
					}}
				/>

				{/* Active & Completed Upload + Transcoding Queue */}
				{tasks.length > 0 && (
					<div className={multiple ? "mt-5 space-y-4" : "space-y-4"}>
						{tasks.map((task) => {
							const uploadPct = Math.min(
								100,
								Math.round(
									(task.uploadedBytes / Math.max(1, task.sizeBytes)) * 100,
								),
							);
							const isUploadingStage =
								task.phase === "uploading" ||
								task.phase === "paused" ||
								task.phase === "network_waiting" ||
								task.phase === "finalizing";
							const isTranscodingStage =
								task.phase === "ffprobe" || task.phase === "transcoding";

							return (
								<div
									key={task.localId}
									className="rounded-2xl border border-border-subtle bg-canvas p-4 shadow-xs transition-all sm:p-5"
								>
									{/* Row 1: File Info & Action Controls */}
									<div className="flex flex-wrap items-start justify-between gap-3">
										<div className="flex min-w-0 items-center gap-3">
											{task.posterUrl ? (
												<div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-black">
													<img
														src={task.posterUrl}
														alt={task.fileName}
														className="h-full w-full object-cover"
													/>
													{task.durationMinutes !== null && (
														<span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
															{task.durationMinutes}m
														</span>
													)}
												</div>
											) : (
												<span
													className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${
														task.phase === "ready"
															? "bg-emerald-100 text-emerald-700"
															: task.phase === "failed" ||
																	task.phase === "network_waiting"
																? "bg-amber-100 text-amber-800"
																: "bg-blush text-purple-deep"
													}`}
												>
													{task.phase === "ready" ? (
														<CheckCircle2 className="size-5" />
													) : isTranscodingStage ? (
														<Cpu className="size-5 animate-pulse" />
													) : (
														<Film className="size-5" />
													)}
												</span>
											)}
											<div className="min-w-0">
												<p className="truncate text-sm font-bold text-ink">
													{task.fileName}
												</p>
												<div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
													<span>{formatBytes(task.sizeBytes)}</span>
													<span>·</span>
													<span>
														Chunks {task.completedParts.length}/
														{task.totalParts}
													</span>
													<span>·</span>
													<span className="inline-flex items-center gap-1 font-medium text-purple-brand">
														<ShieldCheck className="size-3" />
														{task.bucket === "private_source"
															? "Private 720p HLS"
															: "Public R2"}
													</span>
												</div>
											</div>
										</div>

										{/* Pause / Resume / Refresh / Cancel Buttons */}
										<div className="flex items-center gap-1.5">
											{task.phase === "uploading" && (
												<Button
													type="button"
													size="sm"
													variant="outline"
													onClick={() => handlePause(task.localId)}
													className="h-9 rounded-lg px-3 text-xs"
												>
													<Pause className="mr-1.5 size-3.5" />
													Pause
												</Button>
											)}
											{(task.phase === "paused" ||
												task.phase === "network_waiting" ||
												task.phase === "failed") && (
												<Button
													type="button"
													size="sm"
													variant="deep"
													onClick={() => handleResume(task.localId)}
													className="h-9 rounded-lg px-3 text-xs"
												>
													<Play className="mr-1.5 size-3.5" />
													{task.phase === "failed" ? "Retry" : "Resume"}
												</Button>
											)}
											{isTranscodingStage && (
												<Button
													type="button"
													size="sm"
													variant="outline"
													onClick={() => void handleRefreshJobStatus(task)}
													className="h-9 rounded-lg px-3 text-xs"
												>
													<RefreshCw className="mr-1.5 size-3.5" />
													Refresh
												</Button>
											)}
											{task.phase !== "ready" ? (
												<button
													type="button"
													onClick={() => void handleCancel(task)}
													aria-label="Cancel upload"
													title="Cancel upload & free R2 parts"
													className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
												>
													<Trash2 className="size-4" />
												</button>
											) : (
												<button
													type="button"
													onClick={() =>
														setTasks((prev) =>
															prev.filter((t) => t.localId !== task.localId),
														)
													}
													aria-label="Dismiss completed card"
													className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-editorial hover:text-ink"
												>
													<X className="size-4" />
												</button>
											)}
										</div>
									</div>

									{/* Row 2: Live Progress Bar (Upload % OR Transcode % + Elapsed Timer + Shimmer) */}
									<div className="mt-4 space-y-1.5">
										<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
											<span className="font-semibold text-ink">
												{task.phase === "uploading" &&
													`Uploading ${formatBytes(task.sizeBytes)}… ${uploadPct}%`}
												{task.phase === "paused" &&
													`Paused at ${uploadPct}% — click Resume anytime`}
												{task.phase === "network_waiting" &&
													`Paused (network drop) at ${uploadPct}%`}
												{task.phase === "finalizing" &&
													`Finishing upload & waking encoder… (${formatElapsed(task.startedAtMs, nowMs)})`}
												{task.phase === "ffprobe" &&
													`Starting 720p HD encoder (~20s) · ${formatElapsed(task.startedAtMs, nowMs)}`}
												{task.phase === "transcoding" &&
													`Encoding 720p HLS… ${task.transcodeProgress}% · ${formatElapsed(task.startedAtMs, nowMs)}`}
												{task.phase === "ready" && "Ready for learners"}
												{task.phase === "failed" &&
													"Upload or transcode failed"}
											</span>
											<span className="font-mono text-[11px] text-ink-muted">
												{task.phase === "uploading"
													? `${formatBytes(task.uploadedBytes)} / ${formatBytes(task.sizeBytes)} · ${(task.speedBytesPerSec / (1024 * 1024)).toFixed(1)} MB/s · ${formatEta(task.sizeBytes - task.uploadedBytes, task.speedBytesPerSec)}`
													: isUploadingStage
														? `${formatBytes(task.uploadedBytes)} / ${formatBytes(task.sizeBytes)}`
														: task.transcodeStrategy}
											</span>
										</div>

										<div className="h-2.5 w-full overflow-hidden rounded-full bg-editorial">
											<div
												className={`h-full rounded-full transition-all duration-300 ${
													task.phase === "ready"
														? "bg-emerald-600"
														: task.phase === "paused" ||
																task.phase === "network_waiting"
															? "bg-amber-500"
															: task.phase === "finalizing" ||
																	task.phase === "ffprobe"
																? "animate-pulse bg-pink-brand"
																: isTranscodingStage
																	? "bg-pink-brand"
																	: "bg-purple-deep"
												}`}
												style={{
													width: `${
														task.phase === "finalizing"
															? 95
															: isUploadingStage
																? Math.max(4, uploadPct)
																: task.phase === "ffprobe"
																	? Math.max(25, task.transcodeProgress)
																	: Math.max(8, task.transcodeProgress)
													}%`,
												}}
											/>
										</div>
									</div>

									{/* Error / Network Drop Notice */}
									{task.errorMessage && (
										<div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
											<AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-700" />
											<span>{task.errorMessage}</span>
										</div>
									)}

									{/* Row 3: 4-Stage Visual Pipeline Stepper */}
									{task.mimeType.startsWith("video/") && (
										<div className="mt-4 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3.5 sm:grid-cols-4">
											{PIPELINE_STEPS.map((step, idx) => {
												const state = getStepState(task.phase, step.key);
												return (
													<div
														key={step.key}
														className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium ${
															state === "done"
																? "bg-emerald-50 text-emerald-800"
																: state === "active"
																	? "bg-blush/70 text-purple-deep font-semibold"
																	: state === "error"
																		? "bg-red-50 text-red-700"
																		: "bg-editorial/50 text-ink-muted"
														}`}
													>
														{state === "done" ? (
															<CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
														) : state === "active" ? (
															<Loader2 className="size-3.5 shrink-0 animate-spin text-purple-deep" />
														) : (
															<span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">
																{idx + 1}
															</span>
														)}
														<span className="truncate">{step.label}</span>
													</div>
												);
											})}
										</div>
									)}
								</div>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
}
