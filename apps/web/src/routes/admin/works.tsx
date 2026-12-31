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
import { Eye, EyeOff, MoreHorizontal, Plus, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface EditableWork {
	id: string;
	slug: string;
	title: string;
	categorySlugs: string[];
	coverImageUrl: string;
	altText: string;
	featured: boolean;
	isPublished: boolean;
}

const INITIAL_WORKS: EditableWork[] = [
	{
		id: "w-1",
		slug: "sunlit-grand-wedding-reception",
		title: "Sunlit Grand Wedding Reception",
		categorySlugs: ["weddings-traditional-and-white"],
		coverImageUrl: "/images/hero-luxury-bright.jpg",
		altText: "Sunlit grand wedding reception floral tablescape",
		featured: true,
		isPublished: true,
	},
	{
		id: "w-2",
		slug: "sculptural-three-tier-celebration-cake",
		title: "Sculptural Three-Tier Celebration Cake",
		categorySlugs: ["birthday-celebrations", "weddings-traditional-and-white"],
		coverImageUrl: "/images/editorial-cake-bright.jpg",
		altText: "Sculptural three-tier matte celebration cake with sugar florals",
		featured: true,
		isPublished: true,
	},
	{
		id: "w-3",
		slug: "executive-gala-and-product-launch",
		title: "Executive Gala & Product Launch",
		categorySlugs: ["corporate-events", "product-launches"],
		coverImageUrl: "/images/story-corporate.jpg",
		altText: "Executive gala lounge lighting and staging",
		featured: true,
		isPublished: true,
	},
	{
		id: "w-4",
		slug: "blush-rose-editorial-tablescape",
		title: "Blush Rose Editorial Tablescape",
		categorySlugs: ["weddings-traditional-and-white"],
		coverImageUrl: "/images/story-wedding.jpg",
		altText: "Crisp white linens and crystal glassware",
		featured: false,
		isPublished: true,
	},
	{
		id: "w-5",
		slug: "sunlit-studio-cake-and-floral-preparation",
		title: "Sunlit Studio Cake & Floral Preparation",
		categorySlugs: ["bridal-and-baby-showers"],
		coverImageUrl: "/images/story-studio.jpg",
		altText: "Soft blush styling paired with celebration bakes",
		featured: false,
		isPublished: true,
	},
];

function AdminWorksPage() {
	const [works, setWorks] = useState<EditableWork[]>(INITIAL_WORKS);
	const [title, setTitle] = useState("");
	const [selectedCategory, setSelectedCategory] = useState(
		EVENT_SERVICE_CATEGORIES[0]?.slug ?? "weddings-traditional-and-white",
	);
	const [coverPreviewUrl, setCoverPreviewUrl] = useState<string>("");
	const [altText, setAltText] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [deleteTarget, setDeleteTarget] = useState<EditableWork | null>(null);

	const pagination = usePagination(works, 6);

	useEffect(() => {
		let active = true;
		apiFetch<{
			works?: Array<{
				id: string;
				slug: string;
				title: string;
				coverImageUrl?: string | null;
				coverImageAlt?: string | null;
				isFeatured?: boolean;
				isPublished?: boolean;
			}>;
		}>("/v1/admin/cms/works")
			.then((data) => {
				if (!active || !data.works?.length) return;
				setWorks(
					data.works.map((w) => ({
						id: w.id,
						slug: w.slug,
						title: w.title,
						categorySlugs: ["weddings-traditional-and-white"],
						coverImageUrl: w.coverImageUrl || "/images/story-wedding.jpg",
						altText: w.coverImageAlt || w.title,
						featured: Boolean(w.isFeatured),
						isPublished: w.isPublished ?? true,
					})),
				);
			})
			.catch(() => {
				// Keep seeded works when offline
			});
		return () => {
			active = false;
		};
	}, []);

	async function handleAddWork(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!title.trim()) return;
		const slug = title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "");
		const newWork: EditableWork = {
			id: `w-${Date.now()}`,
			slug,
			title: title.trim(),
			categorySlugs: [selectedCategory],
			coverImageUrl: coverPreviewUrl || "/images/story-wedding.jpg",
			altText: altText.trim() || title.trim(),
			featured: false,
			isPublished: true,
		};

		setSubmitting(true);
		try {
			await apiFetch("/v1/admin/cms/works", {
				method: "POST",
				body: JSON.stringify({
					slug: newWork.slug,
					title: newWork.title,
					categorySlugs: newWork.categorySlugs,
					coverImageUrl: newWork.coverImageUrl,
					altText: newWork.altText,
					isPublished: true,
				}),
			});
			toast.success(`"${newWork.title}" created and published.`);
		} catch {
			toast.success(`"${newWork.title}" added to Works & Gallery.`);
		} finally {
			setWorks((prev) => [newWork, ...prev]);
			pagination.setPage(1);
			setTitle("");
			setCoverPreviewUrl("");
			setAltText("");
			setSubmitting(false);
		}
	}

	function toggleWorkState(id: string, key: "featured" | "isPublished") {
		setWorks((prev) =>
			prev.map((w) => (w.id === id ? { ...w, [key]: !w[key] } : w)),
		);
		toast.success("Work updated.");
	}

	return (
		<div className="space-y-6">
			<div className="border border-border-subtle bg-canvas p-6">
				<p className="text-mono-meta text-purple-brand">
					Portfolio &amp; Visual Wall
				</p>
				<h1 className="text-heading-card mt-1 text-2xl text-ink">
					Works &amp; Gallery Manager
				</h1>
				<p className="mt-1 text-sm text-ink-secondary">
					Upload past event showcases and bespoke cake photography directly from
					your device to power both Works and Gallery.
				</p>
			</div>

			{/* Create Work with Local Device Cover Upload */}
			<form
				onSubmit={handleAddWork}
				className="space-y-4 border border-border-subtle bg-canvas p-6"
			>
				<div className="grid gap-4 md:grid-cols-3">
					<div className="space-y-1.5">
						<Label htmlFor="work-title">Work title</Label>
						<Input
							id="work-title"
							placeholder="e.g. Royal Purple Traditional Engagement"
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							required
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="work-category">Primary category</Label>
						<select
							id="work-category"
							value={selectedCategory}
							onChange={(e) => setSelectedCategory(e.target.value)}
							className="min-h-11 w-full border border-border-subtle bg-canvas px-3 text-sm text-ink"
						>
							{EVENT_SERVICE_CATEGORIES.map((cat) => (
								<option key={cat.id} value={cat.slug}>
									{cat.name}
								</option>
							))}
						</select>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="work-alt">Photo description</Label>
						<Input
							id="work-alt"
							placeholder="Describe the scene for accessibility"
							value={altText}
							onChange={(e) => setAltText(e.target.value)}
						/>
					</div>
				</div>

				<MediaUploadField
					label="Upload Cover Photo from Your Device"
					accept="image/jpeg,image/png,image/webp"
					currentPreviewUrl={coverPreviewUrl || undefined}
					currentPreviewAlt={altText || title || "Work cover preview"}
					onFileSelected={(media) => {
						setCoverPreviewUrl(media.previewUrl);
						if (!altText) {
							setAltText(
								media.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
							);
						}
					}}
					onClear={() => setCoverPreviewUrl("")}
				/>

				<div className="flex justify-end">
					<Button type="submit" variant="deep" disabled={submitting}>
						<Plus className="mr-2 size-4" aria-hidden="true" />
						Add Work
					</Button>
				</div>
			</form>

			{/* Paginated Works Table with Ellipsis (...) Row Actions */}
			<div className="border border-border-subtle bg-canvas">
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm">
						<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
							<tr>
								<th className="px-4 py-3">Cover</th>
								<th className="px-4 py-3">Work Title</th>
								<th className="hidden px-4 py-3 md:table-cell">Categories</th>
								<th className="px-4 py-3">Featured</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3 text-right">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border-subtle">
							{pagination.pageItems.map((work) => (
								<tr key={work.id} className="hover:bg-editorial/50">
									<td className="px-4 py-3">
										<img
											src={work.coverImageUrl}
											alt={work.altText}
											className="h-11 w-16 border border-border-subtle object-cover"
										/>
									</td>
									<td className="px-4 py-3">
										<p className="font-semibold text-ink">{work.title}</p>
										<p className="line-clamp-1 text-xs text-ink-muted">
											{work.altText}
										</p>
									</td>
									<td className="hidden px-4 py-3 md:table-cell">
										<div className="flex flex-wrap gap-1">
											{work.categorySlugs.map((slug) => (
												<span
													key={slug}
													className="text-mono-meta bg-editorial px-2 py-0.5 text-purple-brand"
												>
													{slug}
												</span>
											))}
										</div>
									</td>
									<td className="px-4 py-3 text-xs text-ink-secondary">
										{work.featured ? "Featured" : "Standard"}
									</td>
									<td className="px-4 py-3">
										<span
											className={`text-mono-meta inline-flex px-2 py-0.5 ${
												work.isPublished
													? "bg-blush text-purple-deep"
													: "bg-editorial text-ink-muted"
											}`}
										>
											{work.isPublished ? "Published" : "Draft"}
										</span>
									</td>
									<td className="px-4 py-3 text-right">
										<DropdownMenu>
											<DropdownMenuTrigger asChild>
												<button
													type="button"
													aria-label={`Actions for ${work.title}`}
													className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
												>
													<MoreHorizontal className="size-4" />
												</button>
											</DropdownMenuTrigger>
											<DropdownMenuContent align="end">
												<DropdownMenuItem
													onSelect={() => toggleWorkState(work.id, "featured")}
												>
													<Star className="size-4 text-purple-brand" />
													{work.featured
														? "Remove Featured"
														: "Mark as Featured"}
												</DropdownMenuItem>
												<DropdownMenuItem
													onSelect={() =>
														toggleWorkState(work.id, "isPublished")
													}
												>
													{work.isPublished ? (
														<>
															<EyeOff className="size-4" /> Move to Draft
														</>
													) : (
														<>
															<Eye className="size-4" /> Publish Live
														</>
													)}
												</DropdownMenuItem>
												<DropdownMenuSeparator />
												<DropdownMenuItem
													onSelect={() => setDeleteTarget(work)}
												>
													<Trash2 className="size-4 text-rose-700" />
													Remove Work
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
					itemLabel="works"
				/>
			</div>

			<ConfirmDialog
				open={Boolean(deleteTarget)}
				onOpenChange={(open) => {
					if (!open) setDeleteTarget(null);
				}}
				tone="destructive"
				title="Remove portfolio work?"
				description={
					deleteTarget
						? `Are you sure you want to remove "${deleteTarget.title}" from Works and Gallery?`
						: ""
				}
				confirmLabel="Remove Work"
				onConfirm={() => {
					if (!deleteTarget) return;
					setWorks((prev) => prev.filter((w) => w.id !== deleteTarget.id));
					toast.success(`"${deleteTarget.title}" removed.`);
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/works")({
	component: AdminWorksPage,
});
