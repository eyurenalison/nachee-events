import {
	Breadcrumbs,
	EVENT_SERVICE_CATEGORIES,
	type LightboxItem,
	MediaLightbox,
	PaginationBar,
	SplitCtaContent,
	StaggerGroup,
	StaggerItem,
	usePagination,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Film, Image as ImageIcon } from "lucide-react";
import { useMemo, useState } from "react";

interface GalleryMediaItem extends LightboxItem {
	categorySlug: string;
	mediaType: "photo" | "video";
}

/**
 * Powered by the same CMS Works & Media library (no duplicate admin upload workflow).
 */
const GALLERY_MEDIA: readonly GalleryMediaItem[] = [
	{
		id: "gal-1",
		title: "Sunlit Grand Wedding Reception",
		category: "Weddings (Traditional & White)",
		categorySlug: "weddings-traditional-and-white",
		mediaType: "photo",
		caption: "Arched-window floral reception hall and crisp linen tablescapes.",
		imageUrl: "/images/hero-luxury-bright.jpg",
	},
	{
		id: "gal-2",
		title: "Sculptural Three-Tier Celebration Cake",
		category: "Birthday Celebrations",
		categorySlug: "birthday-celebrations",
		mediaType: "photo",
		caption: "Matte white fondant with blush and plum sugar florals on marble.",
		imageUrl: "/images/editorial-cake-bright.jpg",
	},
	{
		id: "gal-3",
		title: "Blush Rose Editorial Tablescape",
		category: "Weddings (Traditional & White)",
		categorySlug: "weddings-traditional-and-white",
		mediaType: "photo",
		caption:
			"Crystal glassware, taper candles, and layered garden rose styling.",
		imageUrl: "/images/story-wedding.jpg",
	},
	{
		id: "gal-4",
		title: "Executive Gala & Product Launch",
		category: "Corporate Events",
		categorySlug: "corporate-events",
		mediaType: "photo",
		caption: "Contemporary architectural lounge staging and evening lighting.",
		imageUrl: "/images/story-corporate.jpg",
	},
	{
		id: "gal-5",
		title: "Sunlit Baking & Styling Studio",
		category: "Bridal & Baby Showers",
		categorySlug: "bridal-and-baby-showers",
		mediaType: "photo",
		caption: "Behind-the-scenes floral and cake preparation in natural light.",
		imageUrl: "/images/story-studio.jpg",
	},
	{
		id: "gal-6",
		title: "Candlelit Reception Ballroom",
		category: "Anniversaries",
		categorySlug: "anniversaries",
		mediaType: "photo",
		caption: "Overhead floral chandeliers and warm evening reception ambiance.",
		imageUrl: "/images/hero-event.jpg",
	},
];

function GalleryPage() {
	const [activeCategory, setActiveCategory] = useState<string>("all");
	const [mediaType, setMediaType] = useState<"all" | "photo" | "video">("all");
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

	const filtered = useMemo(() => {
		return GALLERY_MEDIA.filter((item) => {
			const matchesCategory =
				activeCategory === "all" || item.categorySlug === activeCategory;
			const matchesType = mediaType === "all" || item.mediaType === mediaType;
			return matchesCategory && matchesType;
		});
	}, [activeCategory, mediaType]);

	const pagination = usePagination(filtered, 6);

	return (
		<div className="bg-canvas text-ink">
			{/* Compact Architectural Header so visuals sit right above the fold on mobile */}
			<section className="border-b border-border-subtle bg-editorial px-4 pb-6 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-12">
				<div className="mx-auto max-w-[1440px]">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link
										to="/"
										className="hover:text-purple-brand hover:underline"
									>
										{label}
									</Link>
								),
							},
							{ label: "Gallery" },
						]}
					/>

					<div className="mt-5 flex flex-col justify-between gap-5 lg:mt-8 lg:flex-row lg:items-end">
						<div className="max-w-3xl space-y-3">
							<p className="text-mono-meta text-purple-brand">
								Visual Library • Photos &amp; Event Reels
							</p>
							<WordBoxHeading
								as="h1"
								words={["Nachee", "Gallery"]}
								className="text-display-section"
							/>
							<p className="hidden max-w-2xl text-base leading-relaxed text-ink-secondary sm:block">
								Browse pure visuals across our 15 event categories and bespoke
								baking studio — powered directly by our Works &amp; Media
								library.
							</p>
						</div>

						<div className="hidden lg:block">
							<Link to="/works" className="group shrink-0">
								<SplitCtaContent label="Event Showcases" tone="dark" />
							</Link>
						</div>
					</div>

					{/* Compact Filter Bar: Category Dropdown + All/Photos/Videos Toggle */}
					<div className="mt-5 flex flex-wrap items-center gap-3 lg:mt-8">
						<div className="min-w-52 flex-1 sm:max-w-xs">
							<label htmlFor="gallery-category-select" className="sr-only">
								Filter gallery by event category
							</label>
							<select
								id="gallery-category-select"
								value={activeCategory}
								onChange={(e) => setActiveCategory(e.target.value)}
								className="text-mono-meta min-h-11 w-full rounded-none border border-ink bg-canvas px-3.5 py-2 text-ink"
							>
								<option value="all">
									All 15 Categories ({GALLERY_MEDIA.length})
								</option>
								{EVENT_SERVICE_CATEGORIES.map((cat) => (
									<option key={cat.id} value={cat.slug}>
										{cat.name}
									</option>
								))}
							</select>
						</div>

						<div
							role="tablist"
							aria-label="Filter by media type"
							className="inline-flex divide-x divide-ink border border-ink bg-canvas"
						>
							{(
								[
									{ id: "all", label: "All", icon: null },
									{ id: "photo", label: "Photos", icon: ImageIcon },
									{ id: "video", label: "Videos", icon: Film },
								] as const
							).map((tab) => {
								const Icon = tab.icon;
								const active = mediaType === tab.id;

								return (
									<button
										key={tab.id}
										type="button"
										role="tab"
										aria-selected={active}
										onClick={() => setMediaType(tab.id)}
										className={`text-mono-meta inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 transition-colors cursor-pointer ${
											active
												? "bg-purple-deep text-white"
												: "text-ink hover:bg-blush"
										}`}
									>
										{Icon && <Icon className="size-3.5" aria-hidden="true" />}
										<span>{tab.label}</span>
									</button>
								);
							})}
						</div>
					</div>
				</div>
			</section>

			{/* Borderless Pure Visual Gallery Wall (Cédric Grolet Print Rhythm) */}
			<section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
				{filtered.length === 0 ? (
					<div className="border border-border-subtle bg-editorial p-10 text-center">
						<p className="text-heading-card text-ink">
							No media items match this filter yet
						</p>
						<p className="mt-2 text-sm text-ink-muted">
							Event reels and additional category photography are published
							regularly from our Media Library.
						</p>
						<button
							type="button"
							onClick={() => {
								setActiveCategory("all");
								setMediaType("all");
							}}
							className="text-mono-meta mt-5 inline-flex min-h-11 items-center border border-ink bg-canvas px-5 py-2 text-ink hover:bg-purple-deep hover:text-white cursor-pointer"
						>
							Reset Filters
						</button>
					</div>
				) : (
					<>
						<StaggerGroup
							key={`${activeCategory}-${mediaType}-${pagination.page}`}
							className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
						>
							{pagination.pageItems.map((item, idx) => (
								<StaggerItem key={item.id}>
									<button
										type="button"
										onClick={() =>
											setLightboxIndex(
												(pagination.page - 1) * pagination.pageSize + idx,
											)
										}
										className="group relative aspect-4/5 w-full overflow-hidden bg-editorial text-left cursor-pointer"
									>
										{item.imageUrl && (
											<img
												src={item.imageUrl}
												alt={item.title}
												loading="lazy"
												className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
											/>
										)}
										<div className="absolute inset-x-0 bottom-0 bg-black/55 px-3.5 py-3 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
											<p className="text-mono-meta text-pink-brand">
												{item.category}
											</p>
											<p className="mt-0.5 truncate text-sm font-semibold">
												{item.title}
											</p>
										</div>
									</button>
								</StaggerItem>
							))}
						</StaggerGroup>

						<div className="mt-10 border border-border-subtle">
							<PaginationBar
								page={pagination.page}
								totalItems={pagination.totalItems}
								pageSize={pagination.pageSize}
								onPageChange={pagination.setPage}
								onPageSizeChange={pagination.setPageSize}
								pageSizeOptions={[6, 9, 12]}
								itemLabel="visuals"
							/>
						</div>
					</>
				)}

				<MediaLightbox
					items={filtered}
					activeIndex={lightboxIndex}
					onClose={() => setLightboxIndex(null)}
					onSelect={setLightboxIndex}
				/>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/gallery")({
	component: GalleryPage,
});
