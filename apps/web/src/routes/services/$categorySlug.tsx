import {
	Breadcrumbs,
	Button,
	EVENT_SERVICE_CATEGORIES,
	SplitCtaContent,
	StateView,
	StickyMobileCta,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

function ServiceCategoryDetailPage() {
	const { categorySlug } = Route.useParams();
	const category = EVENT_SERVICE_CATEGORIES.find(
		(c) => c.slug === categorySlug,
	);

	if (!category) {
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
			{/* Deep Plum-Purple Architectural Hero Band */}
			<section className="bg-purple-deep px-4 pb-16 pt-10 text-white sm:px-6 lg:px-8 lg:pb-20 lg:pt-14">
				<div className="mx-auto max-w-[1440px]">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link to="/" className="text-white/75 hover:text-pink-brand">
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

					<div className="mt-8 max-w-3xl space-y-5">
						<p className="text-mono-meta text-pink-brand">
							{category.group} • Category #
							{String(category.order).padStart(2, "0")}
						</p>
						<WordBoxHeading
							as="h1"
							words={category.name.split(" ")}
							className="text-display-section"
						/>
						<p className="max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
							{category.summary}
						</p>
						<div className="flex flex-wrap items-center gap-4 pt-2">
							<Link to="/consult" className="group inline-flex">
								<SplitCtaContent
									label={`Enquire About ${category.name}`}
									tone="light"
								/>
							</Link>
							<Link
								to="/works"
								className="text-mono-meta inline-flex min-h-11 items-center border-b border-white/40 pb-0.5 text-white hover:border-pink-brand hover:text-pink-brand"
							>
								View Related Works
							</Link>
						</div>
					</div>
				</div>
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
							Individual service packages, optional pricing guidance, related
							portfolio works, and category-specific FAQs connect directly to
							published CMS projections in Phase 4.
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
						<Link to="/consult">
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
