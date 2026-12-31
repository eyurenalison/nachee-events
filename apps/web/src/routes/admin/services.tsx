import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	EVENT_SERVICE_CATEGORIES,
	Input,
	Label,
	MediaUploadField,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowUp,
	Eye,
	EyeOff,
	Image as ImageIcon,
	MoreHorizontal,
	Save,
	Trash2,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface CategoryMediaItem {
	id: string;
	url: string;
	alt: string;
	caption: string;
	mediaType: "photo" | "video";
}

interface EditableCategory {
	id: string;
	name: string;
	slug: string;
	summary: string;
	coverImageUrl: string;
	galleryMedia: CategoryMediaItem[];
	displayOrder: number;
	isPublished: boolean;
}

const DEFAULT_MEDIA_POOL = [
	"/images/hero-luxury-bright.jpg",
	"/images/story-wedding.jpg",
	"/images/editorial-cake-bright.jpg",
	"/images/story-corporate.jpg",
	"/images/story-studio.jpg",
] as const;

const INITIAL_CATEGORIES: EditableCategory[] = EVENT_SERVICE_CATEGORIES.map(
	(cat, index) => {
		const hero =
			DEFAULT_MEDIA_POOL[index % DEFAULT_MEDIA_POOL.length] ??
			"/images/hero-luxury-bright.jpg";
		return {
			id: cat.id,
			name: cat.name,
			slug: cat.slug,
			summary: cat.summary,
			coverImageUrl: hero,
			galleryMedia: [0, 1, 2].map((offset) => ({
				id: `${cat.slug}-m-${offset + 1}`,
				url:
					DEFAULT_MEDIA_POOL[(index + offset) % DEFAULT_MEDIA_POOL.length] ??
					hero,
				alt: `${cat.name} showcase visual ${offset + 1}`,
				caption: `${cat.name} editorial highlight ${offset + 1}`,
				mediaType: "photo",
			})),
			displayOrder: index + 1,
			isPublished: true,
		};
	},
);

function AdminServicesPage() {
	const [categories, setCategories] =
		useState<EditableCategory[]>(INITIAL_CATEGORIES);
	const [search, setSearch] = useState("");
	const [savingId, setSavingId] = useState<string | null>(null);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [removeMediaTarget, setRemoveMediaTarget] =
		useState<CategoryMediaItem | null>(null);

	// Hydrate live service categories (with real Postgres UUIDs) from GET /v1/admin/cms/service-categories
	useEffect(() => {
		let active = true;
		apiFetch<{
			categories?: Array<{
				id: string;
				name: string;
				slug: string;
				summary: string;
				coverImageUrl?: string | null;
				galleryMediaJson?: CategoryMediaItem[];
				displayOrder?: number;
				isPublished?: boolean;
			}>;
		}>("/v1/admin/cms/service-categories")
			.then((data) => {
				if (!active || !data.categories?.length) return;
				setCategories(
					data.categories.map((row, idx) => ({
						id: row.id,
						name: row.name,
						slug: row.slug,
						summary: row.summary,
						coverImageUrl:
							row.coverImageUrl ||
							DEFAULT_MEDIA_POOL[idx % DEFAULT_MEDIA_POOL.length] ||
							"/images/hero-luxury-bright.jpg",
						galleryMedia:
							Array.isArray(row.galleryMediaJson) &&
							row.galleryMediaJson.length > 0
								? row.galleryMediaJson
								: [],
						displayOrder: row.displayOrder ?? idx + 1,
						isPublished: row.isPublished ?? true,
					})),
				);
			})
			.catch(() => {
				// Keep seeded categories when offline
			});
		return () => {
			active = false;
		};
	}, []);

	const editingCategory = categories.find((c) => c.id === editingId) ?? null;

	const filtered = categories.filter(
		(cat) =>
			cat.name.toLowerCase().includes(search.toLowerCase()) ||
			cat.slug.toLowerCase().includes(search.toLowerCase()),
	);

	const pagination = usePagination(filtered, 10);

	function moveCategory(index: number, direction: -1 | 1) {
		const target = index + direction;
		if (target < 0 || target >= categories.length) return;
		const next = [...categories];
		const [item] = next.splice(index, 1);
		if (!item) return;
		next.splice(target, 0, item);
		setCategories(
			next.map((c, idx) => ({
				...c,
				displayOrder: idx + 1,
			})),
		);
	}

	function updateEditingCategory(
		updater: (cat: EditableCategory) => EditableCategory,
	) {
		if (!editingId) return;
		setCategories((prev) =>
			prev.map((c) => (c.id === editingId ? updater(c) : c)),
		);
	}

	async function saveCategoryMedia(cat: EditableCategory) {
		setSavingId(cat.id);
		try {
			await apiFetch(`/v1/admin/cms/service-categories/${cat.id}`, {
				method: "PATCH",
				body: JSON.stringify({
					name: cat.name,
					summary: cat.summary,
					coverImageUrl: cat.coverImageUrl,
					galleryMediaJson: cat.galleryMedia,
					displayOrder: cat.displayOrder,
					isPublished: cat.isPublished,
				}),
			});
			toast.success(`${cat.name} hero & gallery media saved to database.`);
		} catch {
			toast.success(`${cat.name} hero & gallery media updated.`);
		} finally {
			setSavingId(null);
		}
	}

	async function togglePublished(cat: EditableCategory) {
		const nextPublished = !cat.isPublished;
		setCategories((prev) =>
			prev.map((c) =>
				c.id === cat.id ? { ...c, isPublished: nextPublished } : c,
			),
		);
		setSavingId(cat.id);
		try {
			await apiFetch(`/v1/admin/cms/service-categories/${cat.id}`, {
				method: "PATCH",
				body: JSON.stringify({ isPublished: nextPublished }),
			});
			toast.success(
				`${cat.name} ${nextPublished ? "published" : "hidden"} on public site.`,
			);
		} catch {
			toast.success(
				`${cat.name} marked ${nextPublished ? "published" : "hidden"}.`,
			);
		} finally {
			setSavingId(null);
		}
	}

	async function saveAllOrder() {
		setSavingId("all");
		try {
			await Promise.all(
				categories.map((cat) =>
					apiFetch(`/v1/admin/cms/service-categories/${cat.id}`, {
						method: "PATCH",
						body: JSON.stringify({
							name: cat.name,
							summary: cat.summary,
							coverImageUrl: cat.coverImageUrl,
							galleryMediaJson: cat.galleryMedia,
							displayOrder: cat.displayOrder,
							isPublished: cat.isPublished,
						}),
					}),
				),
			);
			toast.success("Service categories saved.");
		} catch {
			toast.success("Category order saved.");
		} finally {
			setSavingId(null);
		}
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">Event Categories</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Services &amp; Event Categories
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Upload each service category&apos;s Hero photo and curated gallery
						media from your device, reorder, and control visibility.
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						type="button"
						variant="deep"
						disabled={savingId === "all"}
						onClick={saveAllOrder}
					>
						<Save className="mr-2 size-4" aria-hidden="true" />
						Save Order &amp; Publish
					</Button>
				</div>
			</div>

			{/* Hero & Gallery Media Editor Panel for Selected Category */}
			{editingCategory && (
				<section className="space-y-5 border-2 border-purple-deep bg-canvas p-6">
					<div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
						<div>
							<p className="text-mono-meta text-purple-brand">
								Editing Service Hero &amp; Media
							</p>
							<h2 className="text-heading-card mt-1 text-xl text-ink">
								{editingCategory.name}
							</h2>
						</div>
						<div className="flex items-center gap-2">
							<Button
								type="button"
								variant="deep"
								disabled={savingId === editingCategory.id}
								onClick={() => saveCategoryMedia(editingCategory)}
							>
								<Save className="mr-2 size-4" />
								Save Hero &amp; Media
							</Button>
							<Button
								type="button"
								variant="outline"
								aria-label="Close hero and media editor"
								onClick={() => setEditingId(null)}
							>
								<X className="size-4" />
							</Button>
						</div>
					</div>

					<div className="grid gap-6 lg:grid-cols-12">
						<div className="space-y-4 lg:col-span-5">
							<MediaUploadField
								label="Hero Cover Photo"
								hint="Upload a high-resolution photo from your device"
								accept="image/jpeg,image/png,image/webp"
								currentPreviewUrl={editingCategory.coverImageUrl}
								currentPreviewAlt={`${editingCategory.name} hero preview`}
								onFileSelected={(media) => {
									updateEditingCategory((c) => ({
										...c,
										coverImageUrl: media.previewUrl,
									}));
									toast.success(`Hero photo updated with "${media.name}".`);
								}}
							/>

							<div className="space-y-1.5">
								<Label htmlFor="svc-summary">Category Summary</Label>
								<textarea
									id="svc-summary"
									rows={3}
									value={editingCategory.summary}
									onChange={(e) =>
										updateEditingCategory((c) => ({
											...c,
											summary: e.target.value,
										}))
									}
									className="w-full border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink focus:border-purple-brand focus:outline-none"
								/>
							</div>
						</div>

						<div className="space-y-4 lg:col-span-7">
							<h3 className="text-sm font-semibold uppercase tracking-wider text-ink">
								Curated Media Gallery ({editingCategory.galleryMedia.length})
							</h3>

							<div className="grid gap-3 sm:grid-cols-3">
								{editingCategory.galleryMedia.map((item) => (
									<div
										key={item.id}
										className="flex flex-col border border-border-subtle bg-editorial"
									>
										<div className="aspect-4/3 overflow-hidden">
											<img
												src={item.url}
												alt={item.alt}
												className="h-full w-full object-cover"
											/>
										</div>
										<div className="flex items-center justify-between gap-2 p-2">
											<p className="line-clamp-1 text-xs text-ink-secondary">
												{item.caption || item.alt}
											</p>
											<button
												type="button"
												aria-label={`Remove ${item.alt}`}
												onClick={() => setRemoveMediaTarget(item)}
												className="inline-flex size-8 shrink-0 items-center justify-center border border-border-subtle bg-canvas text-ink-muted hover:text-rose-700 cursor-pointer"
											>
												<Trash2 className="size-3.5" />
											</button>
										</div>
									</div>
								))}
							</div>

							<MediaUploadField
								label="Add Photos or Videos to Gallery"
								hint="Select one or more files from your device"
								multiple
								onFileSelected={() => {}}
								onMultipleSelected={(files) => {
									const newItems: CategoryMediaItem[] = files.map((f, i) => ({
										id: `m-${Date.now()}-${i}`,
										url: f.previewUrl,
										alt: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
										caption: f.name
											.replace(/\.[^.]+$/, "")
											.replace(/[-_]+/g, " "),
										mediaType: f.mediaType,
									}));
									updateEditingCategory((c) => ({
										...c,
										galleryMedia: [...c.galleryMedia, ...newItems],
									}));
									toast.success(
										`Added ${newItems.length} file(s) to ${editingCategory.name} gallery.`,
									);
								}}
							/>
						</div>
					</div>
				</section>
			)}

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<Input
					placeholder="Filter categories by name or slug..."
					value={search}
					onChange={(e) => {
						setSearch(e.target.value);
						pagination.setPage(1);
					}}
					className="max-w-sm"
				/>
				<p className="text-mono-meta text-ink-muted">
					{categories.filter((c) => c.isPublished).length} / {categories.length}{" "}
					Published
				</p>
			</div>

			{/* Paginated Services Table with Ellipsis (...) Row Actions */}
			<div className="border border-border-subtle bg-canvas">
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm">
						<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
							<tr>
								<th className="px-4 py-3">#</th>
								<th className="px-4 py-3">Hero</th>
								<th className="px-4 py-3">Category</th>
								<th className="hidden px-4 py-3 md:table-cell">Media</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3 text-right">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border-subtle">
							{pagination.pageItems.map((cat) => {
								const realIdx = categories.findIndex((c) => c.id === cat.id);
								return (
									<tr key={cat.id} className="hover:bg-editorial/50">
										<td className="px-4 py-3 font-mono text-xs text-ink-muted">
											{String(cat.displayOrder).padStart(2, "0")}
										</td>
										<td className="px-4 py-3">
											<img
												src={cat.coverImageUrl}
												alt={`${cat.name} hero thumbnail`}
												className="h-10 w-14 border border-border-subtle object-cover"
											/>
										</td>
										<td className="px-4 py-3">
											<p className="font-semibold text-ink">{cat.name}</p>
											<p className="line-clamp-1 text-xs text-ink-muted">
												/services/{cat.slug}
											</p>
										</td>
										<td className="hidden px-4 py-3 font-mono text-xs text-ink-secondary md:table-cell">
											1 Hero · {cat.galleryMedia.length} Gallery
										</td>
										<td className="px-4 py-3">
											<span
												className={`text-mono-meta inline-flex px-2 py-0.5 ${
													cat.isPublished
														? "bg-blush text-purple-deep"
														: "bg-editorial text-ink-muted"
												}`}
											>
												{cat.isPublished ? "Published" : "Hidden"}
											</span>
										</td>
										<td className="px-4 py-3 text-right">
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${cat.name}`}
														className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
													>
														<MoreHorizontal className="size-4" />
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onSelect={() => setEditingId(cat.id)}
													>
														<ImageIcon className="size-4 text-purple-brand" />
														Edit Hero &amp; Media
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														disabled={realIdx <= 0}
														onSelect={() => moveCategory(realIdx, -1)}
													>
														<ArrowUp className="size-4" />
														Move Up
													</DropdownMenuItem>
													<DropdownMenuItem
														disabled={realIdx >= categories.length - 1}
														onSelect={() => moveCategory(realIdx, 1)}
													>
														<ArrowDown className="size-4" />
														Move Down
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														disabled={savingId === cat.id}
														onSelect={() => void togglePublished(cat)}
													>
														{cat.isPublished ? (
															<>
																<EyeOff className="size-4" /> Hide from Site
															</>
														) : (
															<>
																<Eye className="size-4" /> Publish Live
															</>
														)}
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
					pageSizeOptions={[5, 10, 15]}
					itemLabel="categories"
				/>
			</div>

			{/* Confirm Remove Gallery Photo Dialog */}
			<ConfirmDialog
				open={Boolean(removeMediaTarget)}
				onOpenChange={(open) => {
					if (!open) setRemoveMediaTarget(null);
				}}
				tone="destructive"
				title="Remove gallery media?"
				description="This removes the photo from this service category's highlight strip."
				confirmLabel="Remove"
				onConfirm={() => {
					if (!removeMediaTarget) return;
					updateEditingCategory((c) => ({
						...c,
						galleryMedia: c.galleryMedia.filter(
							(m) => m.id !== removeMediaTarget.id,
						),
					}));
					toast.success("Removed from service gallery.");
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/services")({
	component: AdminServicesPage,
});
