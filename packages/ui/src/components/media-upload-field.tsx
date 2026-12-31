import { Film, Image as ImageIcon, Upload, X } from "lucide-react";
import type * as React from "react";
import { useId, useRef, useState } from "react";

export interface UploadedLocalMedia {
	file: File;
	previewUrl: string;
	name: string;
	mimeType: string;
	sizeBytes: number;
	mediaType: "photo" | "video";
}

export interface MediaUploadFieldProps {
	label?: string;
	hint?: string;
	accept?: string;
	multiple?: boolean;
	currentPreviewUrl?: string;
	currentPreviewAlt?: string;
	onFileSelected: (media: UploadedLocalMedia) => void;
	onMultipleSelected?: (media: UploadedLocalMedia[]) => void;
	onClear?: () => void;
}

function formatFileSize(bytes: number): string {
	if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
	return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function captureVideoPosterFrame(file: File): Promise<string | null> {
	return new Promise((resolve) => {
		if (!file.type.startsWith("video/")) {
			resolve(null);
			return;
		}
		const objectUrl = URL.createObjectURL(file);
		const video = document.createElement("video");
		video.preload = "auto";
		video.muted = true;
		video.playsInline = true;
		let done = false;
		const finish = (dataUrl: string | null) => {
			if (done) return;
			done = true;
			URL.revokeObjectURL(objectUrl);
			video.removeAttribute("src");
			video.load();
			resolve(dataUrl);
		};
		const timer = window.setTimeout(() => finish(null), 4000);
		video.onerror = () => {
			window.clearTimeout(timer);
			finish(null);
		};
		video.onloadedmetadata = () => {
			const dur = Number.isFinite(video.duration) ? video.duration : 0;
			try {
				video.currentTime =
					dur > 0 ? Math.min(1.2, Math.max(0.2, dur * 0.15)) : 0.2;
			} catch {
				window.clearTimeout(timer);
				finish(null);
			}
		};
		video.onseeked = () => {
			window.clearTimeout(timer);
			try {
				const vw = video.videoWidth || 480;
				const vh = video.videoHeight || 270;
				const scale = Math.min(1, 480 / vw);
				const canvas = document.createElement("canvas");
				canvas.width = Math.max(1, Math.round(vw * scale));
				canvas.height = Math.max(1, Math.round(vh * scale));
				const ctx = canvas.getContext("2d");
				if (ctx) {
					ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
					finish(canvas.toDataURL("image/jpeg", 0.8));
					return;
				}
			} catch {
				// Ignore canvas security issues
			}
			finish(null);
		};
		video.src = objectUrl;
	});
}

export function MediaUploadField({
	label = "Upload from your device",
	hint = "JPG, PNG, WebP or MP4 · Drag & drop or click to browse",
	accept = "image/jpeg,image/png,image/webp,video/mp4",
	multiple = false,
	currentPreviewUrl,
	currentPreviewAlt = "Selected media preview",
	onFileSelected,
	onMultipleSelected,
	onClear,
}: MediaUploadFieldProps) {
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement | null>(null);
	const [dragging, setDragging] = useState(false);
	const [lastFileMeta, setLastFileMeta] = useState<{
		name: string;
		sizeLabel: string;
		ext: string;
	} | null>(null);
	const [lastMediaType, setLastMediaType] = useState<"photo" | "video" | null>(
		null,
	);
	const [videoPosterUrl, setVideoPosterUrl] = useState<string | null>(null);

	function processFiles(fileList: FileList | null) {
		if (!fileList || fileList.length === 0) return;
		const parsed: UploadedLocalMedia[] = Array.from(fileList).map((file) => ({
			file,
			previewUrl: URL.createObjectURL(file),
			name: file.name,
			mimeType: file.type || "image/jpeg",
			sizeBytes: file.size,
			mediaType: file.type.startsWith("video/") ? "video" : "photo",
		}));

		const first = parsed[0];
		if (first) {
			const ext =
				first.name.split(".").pop()?.toUpperCase() ||
				(first.mediaType === "video" ? "MP4" : "IMG");
			setLastFileMeta({
				name: first.name,
				sizeLabel: formatFileSize(first.sizeBytes),
				ext,
			});
			setLastMediaType(first.mediaType);
			setVideoPosterUrl(null);
			if (first.mediaType === "video") {
				void captureVideoPosterFrame(first.file).then((poster) => {
					if (poster) setVideoPosterUrl(poster);
				});
			}
			onFileSelected(first);
		}
		if (multiple && onMultipleSelected && parsed.length > 0) {
			onMultipleSelected(parsed);
		}
		if (inputRef.current) {
			inputRef.current.value = "";
		}
	}

	function handleDrop(event: React.DragEvent<HTMLElement>) {
		event.preventDefault();
		setDragging(false);
		processFiles(event.dataTransfer.files);
	}

	const isVideo =
		lastMediaType === "video" ||
		currentPreviewUrl?.endsWith(".mp4") ||
		currentPreviewUrl?.endsWith(".mov") ||
		currentPreviewUrl?.endsWith(".webm") ||
		currentPreviewUrl?.includes("video");

	return (
		<div className="space-y-2">
			{label && (
				<label
					htmlFor={inputId}
					className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
				>
					{label}
				</label>
			)}

			<section
				aria-label={label}
				onDragOver={(e) => {
					e.preventDefault();
					setDragging(true);
				}}
				onDragLeave={() => setDragging(false)}
				onDrop={handleDrop}
				className={`relative rounded-2xl border-2 border-dashed p-4 transition-all ${
					dragging
						? "border-purple-deep bg-blush/50 shadow-xs"
						: "border-border-subtle bg-editorial/40 hover:border-purple-brand/60 hover:bg-editorial/70"
				}`}
			>
				<input
					ref={inputRef}
					id={inputId}
					type="file"
					accept={accept}
					multiple={multiple}
					onChange={(e) => processFiles(e.target.files)}
					className="sr-only"
				/>

				{currentPreviewUrl ? (
					<div className="flex flex-col gap-4 sm:flex-row sm:items-center">
						<div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-canvas shadow-xs">
							{isVideo ? (
								videoPosterUrl ? (
									<>
										<img
											src={videoPosterUrl}
											alt={currentPreviewAlt}
											className="h-full w-full object-cover"
										/>
										<span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-white">
											Video
										</span>
									</>
								) : (
									<div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-stage text-white">
										<Film className="size-6 text-blush" />
										<span className="font-mono text-[9px] uppercase text-white/75">
											Video
										</span>
									</div>
								)
							) : (
								<img
									src={currentPreviewUrl}
									alt={currentPreviewAlt}
									className="h-full w-full object-cover"
								/>
							)}
						</div>

						<div className="min-w-0 flex-1 space-y-2.5">
							<div className="space-y-1">
								<p className="truncate text-sm font-semibold text-ink">
									{lastFileMeta?.name ?? "Selected media"}
								</p>
								{lastFileMeta && (
									<div className="flex items-center gap-1.5">
										<span className="rounded-full bg-blush px-2 py-0.5 font-mono text-[10px] font-semibold text-purple-deep">
											{lastFileMeta.ext}
										</span>
										<span className="font-mono text-[11px] text-ink-muted">
											{lastFileMeta.sizeLabel}
										</span>
									</div>
								)}
							</div>

							<div className="flex flex-wrap gap-2">
								<button
									type="button"
									onClick={() => inputRef.current?.click()}
									className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink transition-colors hover:border-purple-deep hover:bg-purple-deep hover:text-white"
								>
									<Upload className="size-3.5" aria-hidden="true" />
									Replace
								</button>
								{onClear && (
									<button
										type="button"
										onClick={() => {
											setLastFileMeta(null);
											setLastMediaType(null);
											setVideoPosterUrl(null);
											onClear();
										}}
										className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink-muted transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
									>
										<X className="size-3.5" aria-hidden="true" />
										Remove
									</button>
								)}
							</div>
						</div>
					</div>
				) : (
					<button
						type="button"
						onClick={() => inputRef.current?.click()}
						className="group flex w-full cursor-pointer flex-col items-center justify-center gap-2 py-5 text-center"
					>
						<div className="inline-flex size-11 items-center justify-center rounded-xl border border-purple-brand/25 bg-canvas text-purple-deep shadow-xs transition-transform group-hover:scale-105">
							{accept.startsWith("video/") ? (
								<Film className="size-5" aria-hidden="true" />
							) : (
								<ImageIcon className="size-5" aria-hidden="true" />
							)}
						</div>
						<div>
							<p className="text-sm font-semibold text-ink">
								Click to upload from your device{" "}
								<span className="font-normal text-ink-muted">
									or drag &amp; drop
								</span>
							</p>
							<p className="mt-0.5 text-xs text-ink-muted">{hint}</p>
						</div>
					</button>
				)}
			</section>
		</div>
	);
}
