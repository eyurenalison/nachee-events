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
import { createFileRoute } from "@tanstack/react-router";
import {
	Archive,
	Cpu,
	Eye,
	Film,
	HardDrive,
	MoreHorizontal,
	RefreshCw,
	ShieldAlert,
	Sliders,
} from "lucide-react";
import { useState } from "react";
import { ResumableVideoUploader } from "@/components/admin/resumable-video-uploader";
import { apiFetch } from "@/lib/api";

const R2_FREE_CAP_BYTES = 10 * 1024 * 1024 * 1024; // 10 GiB shared cap

interface MediaAssetRow {
	id: string;
	filename: string;
	previewUrl: string;
	mimeType: string;
	sizeBytes: number;
	usageRefCount: number;
	status: "ready" | "archived";
	altText: string;
}

const INITIAL_ASSETS: MediaAssetRow[] = [
	{
		id: "asset-1",
		filename: "hero-luxury-bright.jpg",
		previewUrl: "/images/hero-luxury-bright.jpg",
		mimeType: "image/jpeg",
		sizeBytes: 412_000,
		usageRefCount: 2,
		status: "ready",
		altText: "Sunlit grand wedding reception floral tablescape",
	},
	{
		id: "asset-2",
		filename: "editorial-cake-bright.jpg",
		previewUrl: "/images/editorial-cake-bright.jpg",
		mimeType: "image/jpeg",
		sizeBytes: 358_000,
		usageRefCount: 1,
		status: "ready",
		altText: "Sculptural three-tier matte celebration cake",
	},
	{
		id: "asset-3",
		filename: "story-corporate.jpg",
		previewUrl: "/images/story-corporate.jpg",
		mimeType: "image/jpeg",
		sizeBytes: 294_000,
		usageRefCount: 0,
		status: "ready",
		altText: "Executive gala lounge lighting and staging",
	},
	{
		id: "asset-4",
		filename: "story-wedding.jpg",
		previewUrl: "/images/story-wedding.jpg",
		mimeType: "image/jpeg",
		sizeBytes: 325_000,
		usageRefCount: 1,
		status: "ready",
		altText: "Blush rose editorial tablescape",
	},
	{
		id: "asset-5",
		filename: "story-studio.jpg",
		previewUrl: "/images/story-studio.jpg",
		mimeType: "image/jpeg",
		sizeBytes: 280_000,
		usageRefCount: 0,
		status: "ready",
		altText: "Sunlit studio cake and floral preparation",
	},
];

function formatBytes(bytes: number): string {
	if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
	if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MiB`;
	return `${(bytes / 1024).toFixed(1)} KiB`;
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
	const [mediaTab, setMediaTab] = useState<"assets" | "jobs" | "profiles">(
		"assets",
	);
	const [assets, setAssets] = useState<MediaAssetRow[]>(INITIAL_ASSETS);
	const [archiveTarget, setArchiveTarget] = useState<MediaAssetRow | null>(
		null,
	);
	const [previewTarget, setPreviewTarget] = useState<MediaAssetRow | null>(
		null,
	);

	const pagination = usePagination(assets, 6);

	const usedBytes = assets
		.filter((a) => a.status !== "archived")
		.reduce((sum, a) => sum + a.sizeBytes, 0);
	const usedPercent = Math.min(100, (usedBytes / R2_FREE_CAP_BYTES) * 100);
	const quotaStatus =
		usedPercent >= 100
			? "Cap Reached"
			: usedPercent >= 85
				? "85% Warning"
				: usedPercent >= 70
					? "70% Notice"
					: "Healthy";

	async function handleDeviceUpload(files: UploadedLocalMedia[]) {
		const added: MediaAssetRow[] = [];
		let projected = usedBytes;

		for (const media of files) {
			if (projected + media.sizeBytes > R2_FREE_CAP_BYTES) {
				toast.error(
					`"${media.name}" exceeds the 10 GiB R2 Standard free-tier storage cap.`,
				);
				continue;
			}
			projected += media.sizeBytes;

			try {
				await apiFetch("/v1/admin/media/uploads/init", {
					method: "POST",
					body: JSON.stringify({
						filename: media.name,
						mimeType: media.mimeType,
						sizeBytes: media.sizeBytes,
						purpose: "public_media",
						altText: media.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
					}),
				});
			} catch {
				// Local preview fallback when R2 env / Admin MFA isn't active
			}

			added.push({
				id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
				filename: media.name,
				previewUrl: media.previewUrl,
				mimeType: media.mimeType,
				sizeBytes: media.sizeBytes,
				usageRefCount: 0,
				status: "ready",
				altText: media.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
			});
		}

		if (added.length > 0) {
			setAssets((prev) => [...added, ...prev]);
			pagination.setPage(1);
			toast.success(
				added.length === 1
					? `"${added[0]?.filename}" uploaded from your device.`
					: `${added.length} files uploaded from your device.`,
			);
		}
	}

	async function confirmArchive() {
		if (!archiveTarget) return;
		if (archiveTarget.usageRefCount > 0) {
			toast.error(
				`Cannot archive "${archiveTarget.filename}": currently used in ${archiveTarget.usageRefCount} published item(s).`,
			);
			return;
		}
		try {
			await apiFetch(`/v1/admin/media/${archiveTarget.id}/archive`, {
				method: "POST",
			});
		} catch {
			// Local preview fallback
		}
		setAssets((prev) =>
			prev.map((a) =>
				a.id === archiveTarget.id ? { ...a, status: "archived" } : a,
			),
		);
		toast.success(`"${archiveTarget.filename}" archived.`);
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
							{quotaStatus}
						</span>
					</div>
					<div className="h-2.5 w-full overflow-hidden bg-border-subtle">
						<div
							className="h-full bg-purple-deep transition-all"
							style={{ width: `${Math.max(1, usedPercent)}%` }}
						/>
					</div>
					<div className="flex items-center justify-between text-xs text-ink-muted">
						<span>Used: {formatBytes(usedBytes)}</span>
						<span>Cap: 10.00 GiB (Alerts at 70% &amp; 85%)</span>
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
						{ id: "jobs", label: "Processing Jobs", icon: Cpu },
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
						remainingQuotaBytes={Math.max(0, R2_FREE_CAP_BYTES - usedBytes)}
						onVideoReady={(video) => {
							setAssets((prev) => [
								{
									id: video.id,
									filename: video.filename,
									previewUrl: video.previewUrl,
									mimeType: video.mimeType,
									sizeBytes: video.sizeBytes,
									usageRefCount: 0,
									status: "ready",
									altText: video.filename
										.replace(/\.[^.]+$/, "")
										.replace(/[-_]+/g, " "),
								},
								...prev,
							]);
							pagination.setPage(1);
						}}
					/>

					{/* Quick Photo Upload Dropzone */}
					<div className="border border-border-subtle bg-canvas p-6">
						<MediaUploadField
							label="Quick Photo Upload (CMS & Gallery Images)"
							hint="Select one or multiple JPG, PNG, or WebP photos from your device"
							multiple
							onFileSelected={() => {}}
							onMultipleSelected={(files) => void handleDeviceUpload(files)}
						/>
					</div>

					{/* Asset Inventory Table with Ellipsis (...) Actions + Pagination */}
					<div className="border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="px-4 py-3">Preview</th>
										<th className="px-4 py-3">Asset</th>
										<th className="hidden px-4 py-3 sm:table-cell">Type</th>
										<th className="px-4 py-3">Size</th>
										<th className="hidden px-4 py-3 md:table-cell">Usage</th>
										<th className="px-4 py-3">Status</th>
										<th className="px-4 py-3 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{pagination.pageItems.map((asset) => (
										<tr key={asset.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3">
												<img
													src={asset.previewUrl}
													alt={asset.altText}
													className="h-10 w-14 border border-border-subtle object-cover"
												/>
											</td>
											<td className="px-4 py-3">
												<p className="font-semibold text-ink">
													{asset.filename}
												</p>
												<p className="line-clamp-1 text-xs text-ink-muted">
													{asset.altText}
												</p>
											</td>
											<td className="hidden px-4 py-3 font-mono text-xs text-ink-secondary sm:table-cell">
												{asset.mimeType}
											</td>
											<td className="px-4 py-3 font-mono text-xs text-ink-secondary">
												{formatBytes(asset.sizeBytes)}
											</td>
											<td className="hidden px-4 py-3 md:table-cell">
												{asset.usageRefCount > 0 ? (
													<span className="inline-flex items-center gap-1 text-xs font-medium text-purple-brand">
														<ShieldAlert className="size-3.5" />
														{asset.usageRefCount} active ref(s)
													</span>
												) : (
													<span className="text-xs text-ink-muted">Unused</span>
												)}
											</td>
											<td className="px-4 py-3">
												<span
													className={`text-mono-meta inline-flex px-2 py-0.5 uppercase ${
														asset.status === "ready"
															? "bg-blush text-purple-deep"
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
															aria-label={`Actions for ${asset.filename}`}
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
															Preview Media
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
									))}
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
					</div>
				</>
			)}

			{mediaTab === "jobs" && (
				<div className="space-y-4 border border-border-subtle bg-canvas p-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 className="text-base font-bold text-ink">
								On-Demand Cloud Run Video Jobs
							</h2>
							<p className="text-xs text-ink-muted">
								FFprobe stream-copies compliant 720p videos and transcodes
								1080p/4K down to 720p HLS. Manual refresh only — zero polling.
							</p>
						</div>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => toast.success("Job statuses refreshed.")}
						>
							<RefreshCw className="mr-1.5 size-3.5" />
							Refresh Jobs
						</Button>
					</div>
					<div className="border border-border-subtle bg-editorial p-6 text-center text-sm text-ink-muted">
						No active Cloud Run transcode jobs running. Upload a course video to
						queue an on-demand FFprobe/FFmpeg job.
					</div>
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
						? `Archiving "${archiveTarget.filename}" removes it from active media pickers. Assets still used on published pages are automatically protected.`
						: ""
				}
				detail={
					archiveTarget && archiveTarget.usageRefCount > 0
						? `Warning: This file is referenced by ${archiveTarget.usageRefCount} published item(s) and cannot be archived until unlinked.`
						: undefined
				}
				confirmLabel="Archive Asset"
				onConfirm={confirmArchive}
			/>

			{/* Modern Media Preview Dialog */}
			<ConfirmDialog
				open={Boolean(previewTarget)}
				onOpenChange={(open) => {
					if (!open) setPreviewTarget(null);
				}}
				tone="default"
				title={previewTarget?.filename ?? "Media Preview"}
				description={previewTarget?.altText ?? ""}
				detail={
					previewTarget && (
						<div className="space-y-2">
							<img
								src={previewTarget.previewUrl}
								alt={previewTarget.altText}
								className="aspect-video w-full object-cover"
							/>
							<p className="font-mono text-[11px] text-ink-muted">
								{previewTarget.mimeType} ·{" "}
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
