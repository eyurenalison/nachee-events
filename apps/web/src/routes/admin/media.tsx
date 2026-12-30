import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	MediaUploadField,
	PaginationBar,
	toast,
	type UploadedLocalMedia,
	usePagination,
} from "@nachee/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	AlertTriangle,
	Archive,
	CheckCircle2,
	Clock,
	Cpu,
	Eye,
	Film,
	HardDrive,
	Loader2,
	MoreHorizontal,
	RefreshCw,
	ShieldAlert,
	Sliders,
} from "lucide-react";
import { useState } from "react";
import { ResumableVideoUploader } from "@/components/admin/resumable-video-uploader";
import { apiFetch } from "@/lib/api";

const R2_FREE_CAP_BYTES = 10 * 1024 * 1024 * 1024; // 10 GiB shared cap

interface ApiMediaAsset {
	id: string;
	bucket: string;
	storageKey: string;
	publicUrl: string | null;
	fileName: string;
	mimeType: string;
	sizeBytes: number;
	status: string;
	altText: string;
	isReferenced: boolean;
	createdAt: string;
}

interface MediaAssetsResponse {
	items: ApiMediaAsset[];
	quota: {
		usedBytes: number;
		capBytes: number;
		usagePercent: number;
		remainingBytes: number;
		alertLevel: "ok" | "warning_70" | "critical_85" | "cap_reached";
		uploadsAllowed: boolean;
	};
	r2LiveConfigured: boolean;
}

interface MediaJobItem {
	id: string;
	mediaAssetId: string;
	jobType: string;
	status: string;
	cloudRunExecutionId: string | null;
	progressPercent: number;
	errorMessage: string | null;
	createdAt: string;
	completedAt: string | null;
	fileName: string | null;
	mimeType: string | null;
	sizeBytes: number | null;
	bucket: string | null;
}

interface MediaJobsResponse {
	items: MediaJobItem[];
	transcoderBackend: "github_actions" | "cloud_run" | "sandbox";
}

function formatBytes(bytes: number): string {
	if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
	if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MiB`;
	return `${Math.max(1, Math.round(bytes / 1024))} KiB`;
}

function formatTimestamp(iso: string): string {
	try {
		return new Date(iso).toLocaleString(undefined, {
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch {
		return iso;
	}
}

const ENCODING_PROFILES = [
	{
		code: "720p_mvp",
		label: "720p HD (MVP Single Rendition)",
		maxHeight: 720,
		bitrate: "2400 kbps",
		enabled: true,
	},
	{
		code: "360p_future",
		label: "360p Data Saver (Post-MVP ABR)",
		maxHeight: 360,
		bitrate: "750 kbps",
		enabled: false,
	},
	{
		code: "480p_future",
		label: "480p SD (Post-MVP ABR)",
		maxHeight: 480,
		bitrate: "1200 kbps",
		enabled: false,
	},
	{
		code: "1080p_future",
		label: "1080p Full HD (Post-MVP ABR)",
		maxHeight: 1080,
		bitrate: "4500 kbps",
		enabled: false,
	},
] as const;

function AdminMediaPage() {
	const queryClient = useQueryClient();
	const [mediaTab, setMediaTab] = useState<"assets" | "jobs" | "profiles">(
		"assets",
	);
	const [archiveTarget, setArchiveTarget] = useState<ApiMediaAsset | null>(
		null,
	);
	const [previewTarget, setPreviewTarget] = useState<ApiMediaAsset | null>(
		null,
	);

	// Live Media Assets + R2 Quota (manual/invalidation refresh — zero polling)
	const assetsQuery = useQuery({
		queryKey: ["admin", "media", "assets"],
		queryFn: () => apiFetch<MediaAssetsResponse>("/v1/admin/media"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});

	// Live Processing Jobs (loaded when viewing Jobs tab or manually refreshed — zero polling)
	const jobsQuery = useQuery({
		queryKey: ["admin", "media", "jobs"],
		queryFn: () => apiFetch<MediaJobsResponse>("/v1/admin/media/jobs"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});

	const assets = assetsQuery.data?.items ?? [];
	const jobs = jobsQuery.data?.items ?? [];
	const pagination = usePagination(assets, 6);

	const usedBytes = assetsQuery.data?.quota.usedBytes ?? 0;
	const capBytes = assetsQuery.data?.quota.capBytes ?? R2_FREE_CAP_BYTES;
	const remainingBytes =
		assetsQuery.data?.quota.remainingBytes ?? Math.max(0, capBytes - usedBytes);
	const usedPercent = Math.min(
		100,
		assetsQuery.data?.quota.usagePercent ?? (usedBytes / capBytes) * 100,
	);
	const alertLevel = assetsQuery.data?.quota.alertLevel ?? "ok";
	const quotaStatus =
		alertLevel === "cap_reached"
			? "Cap Reached"
			: alertLevel === "critical_85"
				? "85% Warning"
				: alertLevel === "warning_70"
					? "70% Notice"
					: "Healthy";

	const transcoderLabel =
		jobsQuery.data?.transcoderBackend === "github_actions"
			? "GitHub Actions On-Demand Transcoder"
			: jobsQuery.data?.transcoderBackend === "cloud_run"
				? "Google Cloud Run Video Jobs"
				: "Local Sandbox Transcoder";

	async function handleDeviceUpload(files: UploadedLocalMedia[]) {
		let projected = usedBytes;
		let uploadedCount = 0;

		for (const media of files) {
			if (projected + media.sizeBytes > capBytes) {
				toast.error(
					`"${media.name}" exceeds the 10 GiB R2 Standard free-tier storage cap.`,
				);
				continue;
			}
			projected += media.sizeBytes;

			try {
				const initRes = await apiFetch<{
					asset: { id: string };
					upload: { presignedUrl: string; mode: "r2_live" | "local_sandbox" };
				}>("/v1/admin/media/uploads/init", {
					method: "POST",
					body: JSON.stringify({
						fileName: media.name,
						mimeType: media.mimeType,
						sizeBytes: media.sizeBytes,
						bucket: "public",
						altText: media.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
					}),
				});

				if (initRes.upload.mode === "r2_live") {
					const putRes = await fetch(initRes.upload.presignedUrl, {
						method: "PUT",
						headers: { "Content-Type": media.mimeType },
						body: media.file,
					});
					if (!putRes.ok) {
						throw new Error(`R2 upload failed (HTTP ${putRes.status})`);
					}
				}

				await apiFetch(`/v1/admin/media/uploads/${initRes.asset.id}/complete`, {
					method: "POST",
					body: JSON.stringify({
						altText: media.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
					}),
				});

				uploadedCount += 1;
			} catch (err) {
				toast.error(
					err instanceof Error
						? err.message
						: `Failed to upload "${media.name}".`,
				);
			}
		}

		if (uploadedCount > 0) {
			await queryClient.invalidateQueries({
				queryKey: ["admin", "media", "assets"],
			});
			pagination.setPage(1);
			toast.success(
				uploadedCount === 1
					? "File uploaded to Cloudflare R2."
					: `${uploadedCount} files uploaded to Cloudflare R2.`,
			);
		}
	}

	async function confirmArchive() {
		if (!archiveTarget) return;
		if (archiveTarget.isReferenced) {
			toast.error(
				`Cannot archive "${archiveTarget.fileName}": currently referenced by published content.`,
			);
			return;
		}
		try {
			await apiFetch(`/v1/admin/media/${archiveTarget.id}/archive`, {
				method: "POST",
			});
			await queryClient.invalidateQueries({
				queryKey: ["admin", "media", "assets"],
			});
			toast.success(`"${archiveTarget.fileName}" archived.`);
			setArchiveTarget(null);
		} catch (err) {
			toast.error(
				err instanceof Error ? err.message : "Failed to archive media asset.",
			);
		}
	}

	return (
		<div className="space-y-6">
			{/* Header & R2 Quota Meter */}
			<div className="grid gap-6 border border-border-subtle bg-canvas p-6 lg:grid-cols-12">
				<div className="lg:col-span-7">
					<p className="text-mono-meta text-purple-brand">
						Photos, Videos &amp; Storage
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Media Library &amp; R2 Quota
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Upload photos and videos directly from your computer or phone. Files
						are checked against the shared 10 GiB R2 Standard free-tier cap and
						protected from accidental archival while in use.
					</p>
				</div>

				<div className="flex flex-col justify-center space-y-2 border border-border-subtle bg-editorial p-4 lg:col-span-5">
					<div className="flex items-center justify-between text-xs font-semibold text-ink">
						<span className="inline-flex items-center gap-1.5">
							<HardDrive className="size-4 text-purple-brand" />
							R2 Standard Shared Cap (10 GiB)
						</span>
						<span className="text-mono-meta uppercase text-purple-brand">
							{assetsQuery.isLoading ? "Checking…" : quotaStatus}
						</span>
					</div>
					<div className="h-2.5 w-full overflow-hidden bg-border-subtle">
						<div
							className={`h-full transition-all ${
								alertLevel === "cap_reached"
									? "bg-rose-600"
									: alertLevel === "critical_85"
										? "bg-amber-600"
										: "bg-purple-deep"
							}`}
							style={{
								width: `${Math.max(usedBytes > 0 ? 2 : 0, usedPercent)}%`,
							}}
						/>
					</div>
					<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
						<span>Used: {formatBytes(usedBytes)}</span>
						<span>
							{assetsQuery.data?.r2LiveConfigured
								? "Live R2 Connected"
								: "Sandbox Mode"}{" "}
							· Alerts at 70% &amp; 85%
						</span>
					</div>
				</div>
			</div>

			{/* Media Workspace Tabs: Assets | Processing Jobs | Encoding Profiles */}
			<div className="flex flex-wrap border-b border-border-subtle">
				{(
					[
						{
							id: "assets",
							label: `Media Assets (${assets.length})`,
							icon: Film,
						},
						{
							id: "jobs",
							label: `Processing Jobs (${jobs.length})`,
							icon: Cpu,
						},
						{ id: "profiles", label: "Encoding Profiles", icon: Sliders },
					] as const
				).map((t) => {
					const Icon = t.icon;
					return (
						<button
							key={t.id}
							type="button"
							onClick={() => setMediaTab(t.id)}
							className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
								mediaTab === t.id
									? "border-purple-deep text-purple-deep"
									: "border-transparent text-ink-muted hover:text-ink"
							}`}
						>
							<Icon className="size-4" />
							{t.label}
						</button>
					);
				})}
			</div>

			{mediaTab === "assets" && (
				<>
					{/* Sleek Resumable Chunked Video Uploader + Live Transcoding Pipeline */}
					<ResumableVideoUploader
						remainingQuotaBytes={remainingBytes}
						onVideoReady={() => {
							void queryClient.invalidateQueries({
								queryKey: ["admin", "media", "assets"],
							});
							void queryClient.invalidateQueries({
								queryKey: ["admin", "media", "jobs"],
							});
							pagination.setPage(1);
						}}
					/>

					{/* Quick Photo Upload Dropzone */}
					<div className="border border-border-subtle bg-canvas p-6">
						<MediaUploadField
							label="Quick Photo Upload (CMS & Gallery Images)"
							hint="Select one or multiple JPG, PNG, or WebP photos from your device"
							accept="image/jpeg,image/png,image/webp"
							multiple
							onFileSelected={() => {}}
							onMultipleSelected={(files) => void handleDeviceUpload(files)}
						/>
					</div>

					{/* Asset Inventory Table with Ellipsis (...) Actions + Pagination */}
					<div className="border border-border-subtle bg-canvas">
						<div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
							<p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
								Stored Media Assets ({assets.length})
							</p>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() => {
									void assetsQuery.refetch();
									toast.success("Media library refreshed.");
								}}
							>
								<RefreshCw
									className={`mr-1.5 size-3.5 ${assetsQuery.isFetching ? "animate-spin" : ""}`}
								/>
								Refresh
							</Button>
						</div>

						{assetsQuery.isLoading ? (
							<div className="flex items-center justify-center gap-2 p-10 text-sm text-ink-muted">
								<Loader2 className="size-4 animate-spin text-purple-brand" />
								Loading media assets…
							</div>
						) : assets.length === 0 ? (
							<div className="p-10 text-center">
								<Film className="mx-auto size-8 text-ink-muted" />
								<p className="mt-2 text-sm font-semibold text-ink">
									No media assets uploaded yet
								</p>
								<p className="mt-1 text-xs text-ink-secondary">
									Upload a course video or gallery photo above to store it in
									Cloudflare R2.
								</p>
							</div>
						) : (
							<>
								<div className="overflow-x-auto">
									<table className="w-full text-left text-sm">
										<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
											<tr>
												<th className="px-4 py-3">Preview</th>
												<th className="px-4 py-3">Asset</th>
												<th className="hidden px-4 py-3 sm:table-cell">
													Bucket &amp; Type
												</th>
												<th className="px-4 py-3">Size</th>
												<th className="hidden px-4 py-3 md:table-cell">
													Usage
												</th>
												<th className="px-4 py-3">Status</th>
												<th className="px-4 py-3 text-right">Actions</th>
											</tr>
										</thead>
										<tbody className="divide-y divide-border-subtle">
											{pagination.pageItems.map((asset) => {
												const isVideo = asset.mimeType.startsWith("video/");
												return (
													<tr key={asset.id} className="hover:bg-editorial/50">
														<td className="px-4 py-3">
															{isVideo || !asset.publicUrl ? (
																<div className="flex h-10 w-14 items-center justify-center border border-border-subtle bg-stage text-white">
																	<Film className="size-4" />
																</div>
															) : (
																<img
																	src={asset.publicUrl}
																	alt={asset.altText || asset.fileName}
																	className="h-10 w-14 border border-border-subtle object-cover"
																/>
															)}
														</td>
														<td className="px-4 py-3">
															<p className="font-semibold text-ink">
																{asset.fileName}
															</p>
															<p className="line-clamp-1 text-xs text-ink-muted">
																{asset.altText || asset.storageKey}
															</p>
														</td>
														<td className="hidden px-4 py-3 font-mono text-xs text-ink-secondary sm:table-cell">
															<span className="block">{asset.bucket}</span>
															<span className="text-[11px] text-ink-muted">
																{asset.mimeType}
															</span>
														</td>
														<td className="px-4 py-3 font-mono text-xs text-ink-secondary">
															{formatBytes(asset.sizeBytes)}
														</td>
														<td className="hidden px-4 py-3 md:table-cell">
															{asset.isReferenced ? (
																<span className="inline-flex items-center gap-1 text-xs font-medium text-purple-brand">
																	<ShieldAlert className="size-3.5" />
																	Referenced
																</span>
															) : (
																<span className="text-xs text-ink-muted">
																	Unused
																</span>
															)}
														</td>
														<td className="px-4 py-3">
															<span
																className={`text-mono-meta inline-flex px-2 py-0.5 uppercase ${
																	asset.status === "ready"
																		? "bg-emerald-50 text-emerald-800"
																		: asset.status === "processing"
																			? "bg-blush text-purple-deep"
																			: asset.status === "failed"
																				? "bg-rose-50 text-rose-700"
																				: "bg-editorial text-ink-muted"
																}`}
															>
																{asset.status}
															</span>
														</td>
														<td className="px-4 py-3 text-right">
															<DropdownMenu>
																<DropdownMenuTrigger asChild>
																	<button
																		type="button"
																		aria-label={`Actions for ${asset.fileName}`}
																		className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
																	>
																		<MoreHorizontal className="size-4" />
																	</button>
																</DropdownMenuTrigger>
																<DropdownMenuContent align="end">
																	<DropdownMenuItem
																		onSelect={() => setPreviewTarget(asset)}
																	>
																		<Eye className="size-4 text-purple-brand" />
																		Inspect Details
																	</DropdownMenuItem>
																	<DropdownMenuSeparator />
																	<DropdownMenuItem
																		disabled={asset.status === "archived"}
																		onSelect={() => setArchiveTarget(asset)}
																	>
																		<Archive className="size-4 text-rose-700" />
																		Archive Asset
																	</DropdownMenuItem>
																</DropdownMenuContent>
															</DropdownMenu>
														</td>
													</tr>
												);
											})}
										</tbody>
									</table>
								</div>

								<PaginationBar
									page={pagination.page}
									totalItems={pagination.totalItems}
									pageSize={pagination.pageSize}
									onPageChange={pagination.setPage}
									onPageSizeChange={pagination.setPageSize}
									pageSizeOptions={[6, 10, 20]}
									itemLabel="media files"
								/>
							</>
						)}
					</div>
				</>
			)}

			{mediaTab === "jobs" && (
				<div className="space-y-4 border border-border-subtle bg-canvas p-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-mono-meta text-purple-brand">
								{transcoderLabel}
							</p>
							<h2 className="mt-0.5 text-base font-bold text-ink">
								On-Demand FFprobe &amp; 720p HLS Video Jobs
							</h2>
							<p className="text-xs text-ink-muted">
								FFprobe stream-copies compliant 720p videos and transcodes
								1080p/4K down to 720p HLS. Manual refresh only — zero background
								polling.
							</p>
						</div>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => {
								void jobsQuery.refetch();
								toast.success("Processing jobs refreshed.");
							}}
						>
							<RefreshCw
								className={`mr-1.5 size-3.5 ${jobsQuery.isFetching ? "animate-spin" : ""}`}
							/>
							Refresh Jobs
						</Button>
					</div>

					{jobsQuery.isLoading ? (
						<div className="flex items-center justify-center gap-2 border border-border-subtle bg-editorial/40 p-8 text-sm text-ink-muted">
							<Loader2 className="size-4 animate-spin text-purple-brand" />
							Loading video processing jobs…
						</div>
					) : jobs.length === 0 ? (
						<div className="border border-border-subtle bg-editorial/40 p-8 text-center text-sm text-ink-muted">
							No transcode jobs recorded yet. Upload a private course video to
							dispatch an on-demand FFprobe &amp; 720p HLS job.
						</div>
					) : (
						<div className="overflow-x-auto border border-border-subtle">
							<table className="w-full text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="px-4 py-3">Video Asset</th>
										<th className="px-4 py-3">Job Type</th>
										<th className="px-4 py-3">Progress</th>
										<th className="px-4 py-3">Status</th>
										<th className="hidden px-4 py-3 md:table-cell">Updated</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{jobs.map((job) => (
										<tr key={job.id} className="hover:bg-editorial/40">
											<td className="px-4 py-3">
												<p className="font-semibold text-ink">
													{job.fileName ?? job.mediaAssetId}
												</p>
												{job.errorMessage ? (
													<p className="mt-0.5 inline-flex items-center gap-1 text-xs text-rose-700">
														<AlertTriangle className="size-3 shrink-0" />
														{job.errorMessage}
													</p>
												) : (
													<p className="font-mono text-[11px] text-ink-muted">
														{job.sizeBytes ? formatBytes(job.sizeBytes) : "—"}
														{job.cloudRunExecutionId
															? ` · ${job.cloudRunExecutionId}`
															: ""}
													</p>
												)}
											</td>
											<td className="px-4 py-3 font-mono text-xs text-ink-secondary">
												{job.jobType}
											</td>
											<td className="px-4 py-3">
												<div className="flex items-center gap-2">
													<div className="h-2 w-24 overflow-hidden rounded-full bg-editorial">
														<div
															className={`h-full rounded-full ${
																job.status === "ready"
																	? "bg-emerald-600"
																	: job.status === "failed" ||
																			job.status === "quarantined"
																		? "bg-rose-600"
																		: "bg-purple-deep"
															}`}
															style={{ width: `${job.progressPercent}%` }}
														/>
													</div>
													<span className="font-mono text-xs text-ink-muted">
														{job.progressPercent}%
													</span>
												</div>
											</td>
											<td className="px-4 py-3">
												<span
													className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
														job.status === "ready"
															? "bg-emerald-50 text-emerald-800"
															: job.status === "processing"
																? "bg-blush text-purple-deep"
																: job.status === "failed" ||
																		job.status === "quarantined"
																	? "bg-rose-50 text-rose-700"
																	: "bg-amber-50 text-amber-800"
													}`}
												>
													{job.status === "ready" ? (
														<CheckCircle2 className="size-3" />
													) : job.status === "processing" ? (
														<Loader2 className="size-3 animate-spin" />
													) : job.status === "failed" ? (
														<AlertTriangle className="size-3" />
													) : (
														<Clock className="size-3" />
													)}
													{job.status}
												</span>
											</td>
											<td className="hidden px-4 py-3 font-mono text-xs text-ink-muted md:table-cell">
												{formatTimestamp(job.completedAt ?? job.createdAt)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</div>
			)}

			{mediaTab === "profiles" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Profile</th>
									<th className="px-4 py-3">Max Resolution</th>
									<th className="px-4 py-3">Target Bitrate</th>
									<th className="px-4 py-3">MVP Status</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{ENCODING_PROFILES.map((p) => (
									<tr key={p.code} className="hover:bg-editorial/50">
										<td className="px-4 py-3 font-semibold text-ink">
											{p.label}
										</td>
										<td className="px-4 py-3 font-mono text-xs text-ink-secondary">
											{p.maxHeight}p
										</td>
										<td className="px-4 py-3 font-mono text-xs text-ink-secondary">
											{p.bitrate}
										</td>
										<td className="px-4 py-3">
											<span
												className={`text-mono-meta inline-flex px-2.5 py-0.5 uppercase ${
													p.enabled
														? "bg-emerald-50 text-emerald-800"
														: "bg-editorial text-ink-muted"
												}`}
											>
												{p.enabled
													? "Active (Advertised)"
													: "Disabled (Future ABR)"}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}

			{/* Modern Archive Confirmation Dialog */}
			<ConfirmDialog
				open={Boolean(archiveTarget)}
				onOpenChange={(open) => {
					if (!open) setArchiveTarget(null);
				}}
				tone="destructive"
				title="Archive media asset?"
				description={
					archiveTarget
						? `Archiving "${archiveTarget.fileName}" removes it from active media pickers. Assets still used on published pages are automatically protected.`
						: ""
				}
				detail={
					archiveTarget?.isReferenced
						? "Warning: This file is currently referenced by published content and cannot be archived until unlinked."
						: undefined
				}
				confirmLabel="Archive Asset"
				onConfirm={confirmArchive}
			/>

			{/* Modern Media Inspect Dialog */}
			<ConfirmDialog
				open={Boolean(previewTarget)}
				onOpenChange={(open) => {
					if (!open) setPreviewTarget(null);
				}}
				tone="default"
				title={previewTarget?.fileName ?? "Media Asset Details"}
				description={previewTarget?.altText || previewTarget?.storageKey || ""}
				detail={
					previewTarget && (
						<div className="space-y-2">
							{previewTarget.publicUrl &&
							!previewTarget.mimeType.startsWith("video/") ? (
								<img
									src={previewTarget.publicUrl}
									alt={previewTarget.altText || previewTarget.fileName}
									className="aspect-video w-full object-cover"
								/>
							) : (
								<div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-stage text-white">
									<Film className="size-8 text-blush" />
									<span className="font-mono text-xs text-white/80">
										{previewTarget.bucket === "private_source"
											? "Private Course Video (Signed 720p HLS)"
											: previewTarget.mimeType}
									</span>
								</div>
							)}
							<p className="font-mono text-[11px] text-ink-muted">
								{previewTarget.bucket} · {previewTarget.mimeType} ·{" "}
								{formatBytes(previewTarget.sizeBytes)}
							</p>
						</div>
					)
				}
				confirmLabel="Done"
				cancelLabel="Close"
				onConfirm={() => setPreviewTarget(null)}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/media")({
	component: AdminMediaPage,
});
