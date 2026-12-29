import {
	Breadcrumbs,
	type LightboxItem,
	MediaLightbox,
	SplitCtaContent,
	StateView,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { usePageSeo } from "@/lib/api";

const WORK_DETAILS: Record<
	string,
	{
		title: string;
		category: string;
		categorySlug: string;
		summary: string;
		editorialBody: string;
		gallery: readonly LightboxItem[];
	}
> = {
	"sunlit-grand-wedding-reception": {
		title: "Sunlit Grand Wedding Reception",
		category: "Weddings (Traditional & White)",
		categorySlug: "weddings-traditional-and-white",
		summary:
			"Full-service floral installation, table design, lighting direction, and guest hospitality.",
		editorialBody:
			"An airy architectural reception hall styled with crisp white linens, cascading orchids, and attentive full-day coordination from morning prep through final toast.",
		gallery: [
			{
				id: "g-1",
				title: "Sunlit Grand Wedding Reception",
				category: "Weddings (Traditional & White)",
				caption: "Arched-window floral reception hall and crisp linen tables.",
				imageUrl: "/images/hero-luxury-bright.jpg",
			},
			{
				id: "g-2",
				title: "Blush Rose Editorial Tablescape",
				category: "Weddings (Traditional & White)",
				caption: "Crystal glassware and layered floral dining detail.",
				imageUrl: "/images/story-wedding.jpg",
			},
		],
	},
	"sculptural-three-tier-celebration-cake": {
		title: "Sculptural Three-Tier Celebration Cake",
		category: "Birthday Celebrations",
		categorySlug: "birthday-celebrations",
		summary:
			"Matte fondant finish with handcrafted blush-pink and deep-plum sugar florals.",
		editorialBody:
			"Conceived in our baking studio to pair seamlessly with the celebration's floral palette and architectural staging.",
		gallery: [
			{
				id: "g-3",
				title: "Sculptural Three-Tier Celebration Cake",
				category: "Birthday Celebrations",
				caption:
					"Matte white fondant with blush and plum sugar florals on travertine marble.",
				imageUrl: "/images/editorial-cake-bright.jpg",
			},
		],
	},
};

function WorkDetailPage() {
	const { slug } = Route.useParams();
	const work = WORK_DETAILS[slug];
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

	usePageSeo({
		title: work
			? `${work.title} — Works — Nachee Events`
			: "Showcase Not Found — Nachee Events",
		description: work?.summary ?? "Past event showcase by Nachee Events.",
		canonicalPath: `/works/detail/${slug}`,
	});

	if (!work) {
		return (
			<div className="mx-auto max-w-3xl px-4 py-16">
				<StateView
					variant="empty"
					title="Showcase not found"
					description="This portfolio work could not be found or has not been published yet."
				>
					<Link to="/works" className="group inline-flex">
						<SplitCtaContent label="Back to Works" tone="dark" />
					</Link>
				</StateView>
			</div>
		);
	}

	return (
		<div className="bg-canvas text-ink">
			<section className="border-b border-border-subtle bg-editorial px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
				<div className="mx-auto max-w-[1440px]">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link to="/" className="hover:text-purple-brand">
										{label}
									</Link>
								),
							},
							{
								label: "Works",
								renderLink: (label) => (
									<Link to="/works" className="hover:text-purple-brand">
										{label}
									</Link>
								),
							},
							{ label: work.title },
						]}
					/>

					<div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
						<div className="max-w-3xl space-y-4">
							<p className="text-mono-meta text-purple-brand">
								{work.category}
							</p>
							<WordBoxHeading
								as="h1"
								words={work.title.split(" ")}
								className="text-display-section"
							/>
							<p className="text-base leading-relaxed text-ink-secondary sm:text-lg">
								{work.editorialBody}
							</p>
						</div>

						<Link
							to="/consult"
							search={{ category: work.categorySlug, ref: slug }}
							className="group shrink-0 self-start lg:self-end"
						>
							<SplitCtaContent label="Enquire Similar Event" tone="dark" />
						</Link>
					</div>
				</div>
			</section>

			<section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
				<div className="grid gap-6 md:grid-cols-2">
					{work.gallery.map((item, idx) => (
						<button
							key={item.id}
							type="button"
							onClick={() => setLightboxIndex(idx)}
							className="group overflow-hidden bg-editorial text-left cursor-pointer"
						>
							<div className="aspect-4/3 w-full overflow-hidden">
								{item.imageUrl && (
									<img
										src={item.imageUrl}
										alt={item.title}
										className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
									/>
								)}
							</div>
							<p className="border-t border-border-subtle bg-canvas p-4 text-sm text-ink-secondary">
								{item.caption}
							</p>
						</button>
					))}
				</div>

				<MediaLightbox
					items={work.gallery}
					activeIndex={lightboxIndex}
					onClose={() => setLightboxIndex(null)}
					onSelect={setLightboxIndex}
				/>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/works/detail/$slug")({
	component: WorkDetailPage,
});
