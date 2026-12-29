import {
	Breadcrumbs,
	Button,
	EVENT_SERVICE_CATEGORIES,
	ImageReveal,
	type LightboxItem,
	MediaLightbox,
	SplitCtaContent,
	StaggerGroup,
	StaggerItem,
	StateView,
	StickyMobileCta,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ZoomIn } from "lucide-react";
import { useMemo, useState } from "react";
import { usePageSeo } from "@/lib/api";

const SERVICE_MEDIA_POOL = [
	{
		url: "/images/hero-luxury-bright.jpg",
		label: "Architectural floral styling & sunlit reception direction",
	},
	{
		url: "/images/story-wedding.jpg",
		label: "Bespoke tablescape, linens & intimate guest hospitality",
	},
	{
		url: "/images/editorial-cake-bright.jpg",
		label: "Sculptural tiered celebration cake & handcrafted sugar florals",
	},
	{
		url: "/images/story-corporate.jpg",
		label: "Contemporary room staging, lighting & executive flow",
	},
	{
		url: "/images/story-studio.jpg",
		label: "Studio preparation, floristry & bespoke patisserie details",
	},
] as const;

function getCategoryMedia(order: number, categoryName: string) {
	const hero =
		SERVICE_MEDIA_POOL[(order - 1) % SERVICE_MEDIA_POOL.length] ??
		SERVICE_MEDIA_POOL[0];
	const gallery: LightboxItem[] = [0, 1, 2].map((offset) => {
		const item =
			SERVICE_MEDIA_POOL[(order - 1 + offset) % SERVICE_MEDIA_POOL.length] ??
			SERVICE_MEDIA_POOL[0];
		return {
			id: `svc-${order}-media-${offset + 1}`,
			title: `${categoryName} — Showcase 0${offset + 1}`,
			category: categoryName,
			caption: item.label,
			imageUrl: item.url,
		};
	});
	return { hero, gallery };
}

function ServiceCategoryDetailPage() {
	const { categorySlug } = Route.useParams();
	const category = EVENT_SERVICE_CATEGORIES.find(
		(c) => c.slug === categorySlug,
	);
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

	usePageSeo({
		title: category
			? `${category.name} | Nachee Events`
			: "Service Not Found | Nachee Events",
		description:
			category?.summary ??
			"Explore Nachee Events' 15 event management and bespoke baking categories.",
		canonicalPath: `/services/${categorySlug}`,
	});

	const media = useMemo(() => {
		if (!category) return null;
		return getCategoryMedia(category.order, category.name);
	}, [category]);

	if (!category || !media) {
		return (
			<div className="mx-auto max-w-3xl px-4 py-16">
				<StateView
					variant="empty"
					title="Service category not found"
					description="This category slug does not match one of our active event categories."
				>
					<Button asChild>
						<Link to="/services">Back to all 15 categories</Link>
					</Button>
				</StateView>
			</div>
		);
	}

	return (
		<div className="bg-canvas pb-20 text-ink lg:pb-0">
			{/* Split Architectural Hero Band with Dedicated Category Hero Image */}
			<section className="bg-purple-deep text-white">
				<div className="mx-auto grid max-w-[1440px] lg:grid-cols-12">
					<div className="flex flex-col justify-between px-4 pb-12 pt-8 sm:px-6 lg:col-span-7 lg:px-10 lg:pb-16 lg:pt-12">
						<Breadcrumbs
							items={[
								{
									label: "Home",
									renderLink: (label) => (
										<Link
											to="/"
											className="text-white/75 hover:text-pink-brand"
										>
											{label}
										</Link>
									),
								},
								{
									label: "Services",
									renderLink: (label) => (
										<Link
											to="/services"
											className="text-white/75 hover:text-pink-brand"
										>
											{label}
										</Link>
									),
								},
								{ label: category.name },
							]}
						/>

						<div className="mt-8 space-y-5 lg:mt-12">
							<p className="text-mono-meta text-pink-brand">
								{category.group} • Category #
								{String(category.order).padStart(2, "0")}
							</p>
							<WordBoxHeading
								as="h1"
								words={category.name.split(" ")}
								className="text-display-section"
							/>
							<p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
								{category.summary}
							</p>
							<div className="flex flex-wrap items-center gap-4 pt-2">
								<Link
									to="/consult"
									search={{
										category: category.slug,
										ref: `service:${category.slug}`,
									}}
									className="group inline-flex"
								>
									<SplitCtaContent
										label={`Enquire About ${category.name}`}
										tone="light"
									/>
								</Link>
								<Link
									to="/works"
									className="text-mono-meta inline-flex min-h-11 items-center border-b border-white/40 pb-0.5 text-white hover:border-pink-brand hover:text-pink-brand"
								>
									View All Works
								</Link>
							</div>
						</div>
					</div>

					{/* Category Hero Visual */}
					<div className="relative aspect-4/3 overflow-hidden bg-stage lg:col-span-5 lg:aspect-auto lg:min-h-[460px]">
						<ImageReveal
							src={media.hero.url}
							alt={`${category.name} hero showcase`}
							className="h-full w-full"
							imgClassName="h-full w-full object-cover"
						/>
						<div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-stage/75 via-stage/20 to-transparent p-5">
							<p className="text-mono-meta text-pink-brand">Featured Hero</p>
							<p className="mt-1 text-xs text-white/90">{media.hero.label}</p>
						</div>
					</div>
				</div>
			</section>

			{/* Curated Category Media Gallery (Cédric Grolet Borderless Prints + Zoom Lightbox) */}
			<section className="border-b border-border-subtle bg-editorial px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
				<div className="mx-auto max-w-[1440px]">
					<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
						<div className="space-y-1.5">
							<p className="text-mono-meta text-purple-brand">
								Category Media &amp; Visual Direction
							</p>
							<h2 className="text-heading-section text-ink">
								{category.name} Highlights
							</h2>
						</div>
						<Link
							to="/gallery"
							className="text-mono-meta inline-flex min-h-11 items-center gap-1.5 text-purple-brand hover:underline"
						>
							Explore Full Gallery
							<ArrowRight className="size-3.5" aria-hidden="true" />
						</Link>
					</div>

					<StaggerGroup className="mt-8 grid gap-5 md:grid-cols-3">
						{media.gallery.map((item, idx) => (
							<StaggerItem key={item.id}>
								<button
									type="button"
									onClick={() => setLightboxIndex(idx)}
									aria-label={`Zoom ${item.title}`}
									className="group flex w-full flex-col text-left cursor-pointer"
								>
									<div className="relative aspect-4/5 w-full overflow-hidden bg-canvas">
										{item.imageUrl && (
											<img
												src={item.imageUrl}
												alt={item.title}
												loading="lazy"
												className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-104"
											/>
										)}
										<span className="text-mono-meta absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-stage/85 px-2.5 py-1.5 text-white opacity-90 transition-opacity group-hover:opacity-100">
											<ZoomIn className="size-3.5" aria-hidden="true" />
											Zoom
										</span>
									</div>
									<p className="mt-3 text-sm leading-relaxed text-ink-secondary">
										{item.caption}
									</p>
								</button>
							</StaggerItem>
						))}
					</StaggerGroup>
				</div>

				<MediaLightbox
					items={media.gallery}
					activeIndex={lightboxIndex}
					onClose={() => setLightboxIndex(null)}
					onSelect={setLightboxIndex}
				/>
			</section>

			{/* Clean Architectural 2-Column Hairline Split */}
			<section className="border-b border-border-subtle bg-canvas">
				<div className="mx-auto grid max-w-[1440px] divide-y divide-border-subtle md:grid-cols-2 md:divide-x md:divide-y-0">
					<div className="space-y-3 px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
						<p className="text-mono-meta text-purple-brand">
							01 • Offerings &amp; Process
						</p>
						<h2 className="text-heading-section text-ink">
							Tailored Event &amp; Baking Scope
						</h2>
						<p className="text-sm leading-relaxed text-ink-secondary">
							Every {category.name.toLowerCase()} engagement is shaped around
							your guest count, venue atmosphere, timeline, and bespoke baking
							needs — directed with calm precision from consultation through
							event-day wrap.
						</p>
					</div>

					<div className="space-y-3 px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
						<p className="text-mono-meta text-pink-vivid">
							02 • Guest-First Consultation
						</p>
						<h2 className="text-heading-section text-ink">
							No Account Required to Enquire
						</h2>
						<p className="text-sm leading-relaxed text-ink-secondary">
							Share your preferred date, guest count, and whether you also need
							bespoke celebration baking on the Consult page, then continue
							directly with Nachee Events on WhatsApp.
						</p>
					</div>
				</div>
			</section>

			<StickyMobileCta
				label={category.name}
				sublabel="No account needed to enquire"
				action={
					<Button asChild size="sm" variant="deep">
						<Link
							to="/consult"
							search={{
								category: category.slug,
								ref: `service:${category.slug}`,
							}}
						>
							Consult
							<ArrowRight className="size-4" />
						</Link>
					</Button>
				}
			/>
		</div>
	);
}

export const Route = createFileRoute("/services/$categorySlug")({
	component: ServiceCategoryDetailPage,
});
