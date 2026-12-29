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
import { ArrowUpRight, ZoomIn } from "lucide-react";
import { useMemo, useState } from "react";
import { usePageSeo } from "@/lib/api";

interface WorkShowcase extends LightboxItem {
	slug: string;
	categorySlug: string;
}

const PORTFOLIO_SHOWCASE: readonly WorkShowcase[] = [
	{
		id: "w-1",
		slug: "sunlit-grand-wedding-reception",
		title: "Sunlit Grand Wedding Reception",
		category: "Weddings (Traditional & White)",
		categorySlug: "weddings-traditional-and-white",
		caption:
			"Full-service floral installation, table design, lighting direction, and guest hospitality.",
		imageUrl: "/images/hero-luxury-bright.jpg",
	},
	{
		id: "w-2",
		slug: "blush-rose-editorial-tablescape",
		title: "Blush Rose Editorial Tablescape",
		category: "Weddings (Traditional & White)",
		categorySlug: "weddings-traditional-and-white",
		caption:
			"Crisp white linens, crystal glassware, and layered floral styling for an intimate reception.",
		imageUrl: "/images/story-wedding.jpg",
	},
	{
		id: "w-3",
		slug: "sculptural-three-tier-celebration-cake",
		title: "Sculptural Three-Tier Celebration Cake",
		category: "Birthday Celebrations",
		categorySlug: "birthday-celebrations",
		caption:
			"Matte fondant finish with handcrafted blush-pink and deep-plum sugar florals.",
		imageUrl: "/images/editorial-cake-bright.jpg",
	},
	{
		id: "w-4",
		slug: "executive-gala-and-product-launch",
		title: "Executive Gala & Product Launch",
		category: "Corporate Events",
		categorySlug: "corporate-events",
		caption:
			"Contemporary architectural lounge staging, warm lighting, and seamless evening flow.",
		imageUrl: "/images/story-corporate.jpg",
	},
	{
		id: "w-5",
		slug: "sunlit-studio-cake-and-floral-preparation",
		title: "Sunlit Studio Cake & Floral Preparation",
		category: "Bridal & Baby Showers",
		categorySlug: "bridal-and-baby-showers",
		caption:
			"Soft blush styling paired with bespoke celebration bakes and curated seating.",
		imageUrl: "/images/story-studio.jpg",
	},
	{
		id: "w-6",
		slug: "annual-awards-and-leadership-dinner",
		title: "Annual Awards & Leadership Dinner",
		category: "Award Ceremonies",
		categorySlug: "award-ceremonies",
		caption:
			"Structured run-of-show, VIP hospitality, and cohesive room presentation.",
		imageUrl: "/images/story-corporate.jpg",
	},
];

function WorksPage() {
	usePageSeo({
		title: "Curated Works | Nachee Events",
		description:
			"Explore past event showcases and bespoke celebration cakes across Nachee Events' 15 event categories.",
		canonicalPath: "/works",
	});
	const [activeCategory, setActiveCategory] = useState<string>("all");
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

	const filtered = useMemo(() => {
		if (activeCategory === "all") return PORTFOLIO_SHOWCASE;
		return PORTFOLIO_SHOWCASE.filter(
			(item) => item.categorySlug === activeCategory,
		);
	}, [activeCategory]);

	const pagination = usePagination(filtered, 6);

	return (
		<div className="bg-canvas text-ink">
			{/* Compact Warm Stone Header — keeps gallery visible above the fold on mobile */}
			<section className="border-b border-border-subtle bg-editorial px-4 pb-6 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-12">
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
							{ label: "Works" },
						]}
					/>

					<div className="mt-5 flex flex-col justify-between gap-5 lg:mt-8 lg:flex-row lg:items-end">
						<div className="max-w-3xl space-y-3">
							<p className="text-mono-meta text-purple-brand">
								Portfolio &amp; Past Showcases
							</p>
							<WordBoxHeading
								as="h1"
								words={["Curated", "Works"]}
								className="text-display-section"
							/>
							<p className="hidden max-w-2xl text-base leading-relaxed text-ink-secondary sm:block">
								Photos and video showcases across our 15 event categories and
								bespoke baking studio. Select any piece to open the full gallery
								view.
							</p>
						</div>

						<div className="hidden lg:block">
							<Link to="/consult" className="group shrink-0">
								<SplitCtaContent label="Plan Your Event" tone="dark" />
							</Link>
						</div>
					</div>

					{/* Compact Category Selector: Native select on mobile (all 15 categories in 1 row!) + sleek horizontal strip on md+ */}
					<div className="mt-5 lg:mt-8">
						<div className="flex items-center gap-3 md:hidden">
							<label htmlFor="works-category-select" className="sr-only">
								Filter works by event category
							</label>
							<select
								id="works-category-select"
								value={activeCategory}
								onChange={(e) => setActiveCategory(e.target.value)}
								className="text-mono-meta min-h-11 flex-1 rounded-none border border-ink bg-canvas px-3.5 py-2 text-ink"
							>
								<option value="all">
									All Categories ({PORTFOLIO_SHOWCASE.length})
								</option>
								{EVENT_SERVICE_CATEGORIES.map((cat) => (
									<option key={cat.id} value={cat.slug}>
										{cat.name}
									</option>
								))}
							</select>
						</div>

						<div className="nachee-carousel hidden md:flex">
							<button
								type="button"
								onClick={() => setActiveCategory("all")}
								className={`text-mono-meta min-h-11 whitespace-nowrap border px-4 py-2 transition-colors cursor-pointer ${
									activeCategory === "all"
										? "border-purple-deep bg-purple-deep text-white"
										: "border-ink bg-canvas text-ink hover:bg-blush"
								}`}
							>
								All Works
							</button>
							{EVENT_SERVICE_CATEGORIES.map((cat) => (
								<button
									key={cat.id}
									type="button"
									onClick={() => setActiveCategory(cat.slug)}
									className={`text-mono-meta min-h-11 whitespace-nowrap border px-4 py-2 transition-colors cursor-pointer ${
										activeCategory === cat.slug
											? "border-purple-deep bg-purple-deep text-white"
											: "border-ink bg-canvas text-ink hover:bg-blush"
									}`}
								>
									{cat.name}
								</button>
							))}
						</div>
					</div>
				</div>
			</section>

			{/* Cédric Grolet Borderless Square-Edged Gallery Prints */}
			<section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
				{filtered.length === 0 ? (
					<div className="border border-border-subtle bg-editorial p-10 text-center">
						<p className="text-heading-card text-ink">
							No showcases published in this category yet
						</p>
						<p className="mt-2 text-sm text-ink-muted">
							More event photos and video showcases are published regularly from
							our studio library.
						</p>
						<button
							type="button"
							onClick={() => setActiveCategory("all")}
							className="text-mono-meta mt-5 inline-flex min-h-11 items-center border border-ink bg-canvas px-5 py-2 text-ink hover:bg-purple-deep hover:text-white cursor-pointer"
						>
							Show All Works
						</button>
					</div>
				) : (
					<>
						<StaggerGroup
							key={`${activeCategory}-${pagination.page}`}
							className="grid gap-x-5 gap-y-10 md:grid-cols-2 lg:grid-cols-3"
						>
							{pagination.pageItems.map((work, index) => (
								<StaggerItem key={work.id}>
									<article className="group flex w-full flex-col text-left">
										<button
											type="button"
											onClick={() =>
												setLightboxIndex(
													(pagination.page - 1) * pagination.pageSize + index,
												)
											}
											aria-label={`Zoom ${work.title} in lightbox`}
											className="relative aspect-4/5 w-full overflow-hidden bg-editorial cursor-pointer"
										>
											{work.imageUrl && (
												<img
													src={work.imageUrl}
													alt={work.title}
													loading="lazy"
													className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-104"
												/>
											)}
											<span className="text-mono-meta absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-stage/85 px-2.5 py-1.5 text-white opacity-90 transition-opacity group-hover:opacity-100">
												<ZoomIn className="size-3.5" aria-hidden="true" />
												Zoom
											</span>
										</button>
										<div className="mt-4 space-y-1.5 border-t border-border-subtle pt-4">
											<p className="text-mono-meta text-ink-muted">
												{work.category}
											</p>
											<h2 className="text-heading-card text-ink transition-colors group-hover:text-purple-brand">
												<Link
													to="/works/detail/$slug"
													params={{ slug: work.slug }}
													className="hover:underline"
												>
													{work.title}
												</Link>
											</h2>
											<p className="text-sm leading-relaxed text-ink-secondary">
												{work.caption}
											</p>
											<div className="pt-2">
												<Link
													to="/works/detail/$slug"
													params={{ slug: work.slug }}
													className="text-mono-meta inline-flex items-center gap-1 text-purple-brand hover:underline"
												>
													View Work Details
													<ArrowUpRight
														className="size-3.5"
														aria-hidden="true"
													/>
												</Link>
											</div>
										</div>
									</article>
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
								itemLabel="works"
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

export const Route = createFileRoute("/works/")({
	component: WorksPage,
});
