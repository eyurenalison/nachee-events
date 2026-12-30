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
	const [lastFileMeta, setLastFileMeta] = useState<string | null>(null);
	const [lastMediaType, setLastMediaType] = useState<"photo" | "video" | null>(
		null,
	);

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
			setLastFileMeta(`${first.name} (${formatFileSize(first.sizeBytes)})`);
			setLastMediaType(first.mediaType);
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
		<div className="space-y-2.5">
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
				className={`relative border-2 border-dashed p-4 transition-colors ${
					dragging
						? "border-purple-deep bg-blush/40"
						: "border-border-subtle bg-editorial/60 hover:border-purple-brand"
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
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
						<div className="relative h-24 w-32 shrink-0 overflow-hidden border border-border-subtle bg-canvas">
							{isVideo ? (
								<div className="flex h-full w-full items-center justify-center bg-stage text-white">
									<Film className="size-6" />
								</div>
							) : (
								<img
									src={currentPreviewUrl}
									alt={currentPreviewAlt}
									className="h-full w-full object-cover"
								/>
							)}
						</div>
						<div className="min-w-0 flex-1 space-y-2">
							<p className="truncate text-xs font-medium text-ink">
								{lastFileMeta ?? "Current media selected"}
							</p>
							<div className="flex flex-wrap gap-2">
								<button
									type="button"
									onClick={() => inputRef.current?.click()}
									className="inline-flex min-h-9 items-center gap-1.5 border border-ink bg-canvas px-3 text-xs font-semibold text-ink hover:bg-purple-deep hover:border-purple-deep hover:text-white cursor-pointer"
								>
									<Upload className="size-3.5" aria-hidden="true" />
									Replace from Device
								</button>
								{onClear && (
									<button
										type="button"
										onClick={() => {
											setLastFileMeta(null);
											setLastMediaType(null);
											onClear();
										}}
										className="inline-flex min-h-9 items-center gap-1 border border-border-subtle bg-canvas px-2.5 text-xs text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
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
						className="flex w-full flex-col items-center justify-center gap-2 py-4 text-center cursor-pointer"
					>
						<div className="inline-flex size-11 items-center justify-center border border-purple-brand/30 bg-canvas text-purple-deep">
							<ImageIcon className="size-5" aria-hidden="true" />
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
