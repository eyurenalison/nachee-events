import {
	Breadcrumbs,
	ParallaxImage,
	Reveal,
	SplitCtaContent,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";

const APPROACH_PILLARS = [
	{
		number: "01",
		title: "Intentional Discovery & Concepting",
		body: "We begin with your story, traditions, guest count, and priorities so every design and logistical choice feels personal and cohesive.",
	},
	{
		number: "02",
		title: "Unified Event Management & Bespoke Baking",
		body: "Instead of splitting your celebration across disconnected vendors, Nachee brings event production and artisan cake craft under one studio.",
	},
	{
		number: "03",
		title: "Calm Run-of-Show Execution",
		body: "From vendor timelines to guest hospitality, we manage the details behind the scenes so hosts and guests stay fully present.",
	},
] as const;

function AboutPage() {
	return (
		<div className="bg-canvas text-ink">
			{/* Architectural Editorial Hero */}
			<section className="border-b border-border-subtle bg-editorial px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pb-20 lg:pt-14">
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
							{ label: "About" },
						]}
					/>

					<div className="mt-8 max-w-3xl space-y-5">
						<p className="text-mono-meta text-purple-brand">
							About Nachee Events • Boutique Hospitality &amp; Baking Studio
						</p>
						<WordBoxHeading
							as="h1"
							words={["Warm", "Hospitality.", "Calm", "Precision."]}
							className="text-display-section"
						/>
						<p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
							Nachee Events is an events management and baking studio dedicated
							to thoughtful celebrations, curated portfolio works, special
							trainings, and cohort-based courses.
						</p>
					</div>

					<div className="drake-curve-tr mt-12 overflow-hidden bg-stage shadow-xl">
						<ParallaxImage
							src="/images/hero-luxury-bright.jpg"
							alt="Sunlit luxury wedding reception hall styled with white and blush floral installations"
							className="aspect-16/9 w-full"
							offset={36}
						/>
					</div>
				</div>
			</section>

			{/* Numbered 01 / 02 / 03 Hairline Approach Pillars */}
			<section className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
				<Reveal className="max-w-2xl space-y-2">
					<p className="text-mono-meta text-purple-brand">Our Approach</p>
					<h2 className="text-display-section text-ink">
						How Every Celebration Comes Together.
					</h2>
				</Reveal>

				<div className="mt-12 grid divide-y divide-border-subtle border-y border-border-subtle md:grid-cols-3 md:divide-x md:divide-y-0">
					{APPROACH_PILLARS.map((pillar) => (
						<div
							key={pillar.number}
							className="space-y-4 py-8 md:px-8 md:first:pl-0 md:last:pr-0"
						>
							<span className="text-mono-meta text-pink-vivid">
								{pillar.number}
							</span>
							<h3 className="text-heading-card text-ink">{pillar.title}</h3>
							<p className="text-sm leading-relaxed text-ink-secondary">
								{pillar.body}
							</p>
						</div>
					))}
				</div>
			</section>

			{/* Blush-Pink Studio Spotlight */}
			<section className="bg-pink-soft px-4 py-20 text-ink sm:px-6 lg:px-8">
				<div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-12 lg:items-center">
					<div className="space-y-5 lg:col-span-6">
						<p className="text-mono-meta text-purple-deep">
							Events &amp; Baking Studio
						</p>
						<WordBoxHeading
							words={["Crafted", "For", "Moments"]}
							className="text-display-section"
						/>
						<p className="max-w-lg text-base leading-relaxed text-ink-secondary">
							Whether you are planning a traditional &amp; white wedding, a
							corporate gala, or enrolling in a hands-on training cohort, our
							focus is the same: elevated aesthetics, dependable logistics, and
							genuine warmth.
						</p>
						<div className="flex flex-wrap items-center gap-6 pt-2">
							<Link to="/consult" className="group inline-flex">
								<SplitCtaContent label="Book a Consultation" tone="dark" />
							</Link>
							<Link
								to="/works"
								className="text-mono-meta inline-flex min-h-11 items-center border-b border-ink pb-0.5 text-ink hover:text-purple-deep"
							>
								Explore Works
							</Link>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4 lg:col-span-6">
						<div className="overflow-hidden bg-canvas">
							<img
								src="/images/story-wedding.jpg"
								alt="Editorial wedding reception tablescape"
								loading="lazy"
								className="aspect-3/4 w-full object-cover"
							/>
						</div>
						<div className="overflow-hidden bg-canvas">
							<img
								src="/images/editorial-cake-bright.jpg"
								alt="Sculptural three-tier celebration cake"
								loading="lazy"
								className="aspect-3/4 w-full object-cover"
							/>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/about")({
	component: AboutPage,
});
