import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
	AnimatedRule,
	ImageReveal,
	type LightboxItem,
	MediaLightbox,
	ParallaxImage,
	Reveal,
	ScrollTickerBand,
	SplitCtaContent,
	StaggerGroup,
	StaggerItem,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import {
	motion,
	useReducedMotion,
	useScroll,
	useTransform,
} from "motion/react";
import { useRef, useState } from "react";
import { getCoursesWebUrl } from "@/lib/api";
import { useHeroMediaStore } from "@/stores/hero-media-store";

const CRAFT_TRIPTYCH: readonly LightboxItem[] = [
	{
		id: "triptych-1",
		category: "Weddings",
		title: "Sunlit Grand Reception",
		caption:
			"Architectural white-and-blush floral styling, crystal tablescapes, and calm full-day production.",
		imageUrl: "/images/hero-luxury-bright.jpg",
	},
	{
		id: "triptych-2",
		category: "Bespoke Baking",
		title: "Sculptural Tiered Cake",
		caption:
			"Handcrafted three-tier matte cake with delicate blush and plum sugar florals.",
		imageUrl: "/images/editorial-cake-bright.jpg",
	},
	{
		id: "triptych-3",
		category: "Tablescape",
		title: "Blush Rose Editorial Dining",
		caption:
			"Crisp white linens, taper candlelight, and layered floral styling for intimate celebrations.",
		imageUrl: "/images/story-wedding.jpg",
	},
];

const WHATS_ON_EVENTS = [
	{
		id: "evt-1",
		tags: ["PHYSICAL", "WORKSHOP"],
		title: "Modern Event Styling & Vendor Mastery Workshop",
		meta: "Paid Registration\nLagos Studio",
		summary:
			"Hands-on tablescape composition, vendor coordination, and live run-of-show walkthrough.",
		image: "/images/story-wedding.jpg",
	},
	{
		id: "evt-2",
		tags: ["HYBRID", "BAKING"],
		title: "Foundations of Luxury Celebration Cake Design",
		meta: "Free / Open Session\nIn-Person + Virtual",
		summary:
			"Live demonstration on clean structural stacking, smooth matte finishes, and floral balance.",
		image: "/images/editorial-cake-bright.jpg",
	},
	{
		id: "evt-3",
		tags: ["VIRTUAL", "CLINIC"],
		title: "Corporate Event Operations & Client Pitch Clinic",
		meta: "Free Registration\nPrivate Virtual Link",
		summary:
			"Practical Q&A on scoping corporate proposals, budgeting, and seamless event-day checklists.",
		image: "/images/story-corporate.jpg",
	},
	{
		id: "evt-4",
		tags: ["COHORT", "COURSES"],
		title: "Modern Wedding Production Cohort Track",
		meta: "Verified Account\nPrivate HD Lessons",
		summary:
			"Structured online cohort with pinned curriculum versions and automatic verified PDF certificates.",
		image: "/images/story-studio.jpg",
	},
] as const;

const STUDIO_DIRECTORY = [
	{
		department: "Weddings & Private Celebrations",
		detail:
			"Traditional & white weddings, birthdays, proposals, showers & anniversaries",
		action: "Start Consultation",
		to: "/consult" as const,
	},
	{
		department: "Corporate, Church & Cultural Productions",
		detail:
			"Conferences, product launches, award ceremonies, concerts & fundraisers",
		action: "Explore Categories",
		to: "/services" as const,
	},
	{
		department: "Bespoke Baking Studio",
		detail:
			"Sculptural wedding tiers and handcrafted celebration cakes paired to your event",
		action: "Request Cake Quote",
		to: "/consult" as const,
	},
	{
		department: "Special Trainings & Cohort Courses",
		detail:
			"Guest-accessible workshops and structured online cohorts with certificates",
		action: "View Events & Courses",
		to: "/events" as const,
	},
] as const;

const HOME_FAQS = [
	{
		q: "Do I need an account to request a consultation or register for a special event?",
		a: "No. Consultation enquiries, service booking requests, and special event registrations are all guest-accessible without creating an account.",
	},
	{
		q: "How do Nachee Events cohort courses work?",
		a: "Courses run in scheduled cohorts on our dedicated learning platform with verified learner accounts, pinned curriculum versions, and certificates upon meeting completion criteria.",
	},
	{
		q: "Can Nachee handle both event management and bespoke cakes?",
		a: "Yes. Event management and baking are both core to Nachee Events. Share your occasion details via Consult and we will tailor a unified proposal.",
	},
] as const;

function HomePage() {
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
	const heroRef = useRef<HTMLElement>(null);
	const carouselRef = useRef<HTMLDivElement>(null);
	const { videoUrl, posterUrl } = useHeroMediaStore();
	const [videoFailed, setVideoFailed] = useState(false);
	const coursesUrl = getCoursesWebUrl();
	const prefersReduced = useReducedMotion();

	const { scrollYProgress: heroScroll } = useScroll({
		target: heroRef,
		offset: ["start start", "end start"],
	});
	const heroBgY = useTransform(heroScroll, [0, 1], [0, 96]);
	const heroContentY = useTransform(heroScroll, [0, 1], [0, -48]);
	const heroContentOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.35]);

	const scrollEvents = (direction: -1 | 1) => {
		if (!carouselRef.current) return;
		carouselRef.current.scrollBy({
			left: direction * 380,
			behavior: prefersReduced ? "auto" : "smooth",
		});
	};

	return (
		<div className="bg-canvas text-ink">
			{/* 1. Full-Bleed 100svh Editorial Hospitality Video Hero (Instant Poster + Crisp Loop) */}
			<section
				ref={heroRef}
				className="relative flex min-h-svh flex-col justify-between overflow-hidden bg-editorial text-white"
			>
				<motion.div
					style={prefersReduced ? undefined : { y: heroBgY }}
					className="pointer-events-none absolute inset-0 overflow-hidden"
				>
					{/* Instant-paint poster image underneath so mobile NEVER flashes a black screen */}
					<img
						src={posterUrl}
						alt="Sunlit luxury Nachee Events reception hall with floral tablescapes"
						className="absolute inset-0 h-full w-full object-cover"
					/>

					{/* Full-bleed silent looping HD ambient video */}
					{!prefersReduced && !videoFailed && videoUrl && (
						<video
							key={videoUrl}
							src={videoUrl}
							poster={posterUrl}
							autoPlay
							muted
							loop
							playsInline
							preload="metadata"
							onError={() => setVideoFailed(true)}
							className="relative h-full w-full object-cover"
						/>
					)}

					{/* Balanced gradient scrim for razor-sharp headline & CTA legibility */}
					<div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-black/30" />
				</motion.div>

				{/* Top clearance for fixed header */}
				<div className="h-24 lg:h-32" />

				{/* Bottom-Left Signature Word-Boxed Display Headline + Split CTA */}
				<motion.div
					style={
						prefersReduced
							? undefined
							: { y: heroContentY, opacity: heroContentOpacity }
					}
					className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-end gap-7 px-4 pb-10 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:pb-14"
				>
					<div className="max-w-3xl space-y-5">
						<WordBoxHeading
							as="h1"
							words={["Meet", "Nachee", "Events."]}
							className="text-display-hero"
						/>
						<p className="max-w-xl text-base font-medium leading-relaxed text-white/95 drop-shadow-xs sm:text-lg">
							Boutique events management, sculptural celebration baking, and
							cohort-based learning — crafted with warmth and calm precision.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-3 self-start lg:self-end">
						<Link to="/consult" className="group shrink-0">
							<SplitCtaContent label="Book a Consultation" tone="light" />
						</Link>
						<a
							href={coursesUrl}
							className="text-mono-meta inline-flex min-h-12 items-center gap-1.5 border border-white/40 bg-black/25 px-5 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink"
						>
							<span>Explore Courses</span>
							<ArrowUpRight className="size-3.5" aria-hidden="true" />
						</a>
					</div>
				</motion.div>
			</section>

			{/* 2. Architectural Giant Top-Right Curve Editorial Statement (Scroll Parallax) */}
			<section className="bg-editorial px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
				<div className="mx-auto max-w-[1440px]">
					<div className="drake-curve-tr relative overflow-hidden bg-stage text-white shadow-xl">
						<ParallaxImage
							src="/images/story-studio.jpg"
							alt="Sunlit Nachee Events design and baking studio worktable"
							className="aspect-4/5 w-full sm:aspect-16/10 lg:aspect-21/10"
							offset={36}
						/>
						<div className="absolute inset-0 bg-black/42" />

						<Reveal className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 lg:max-w-2xl lg:p-14">
							<p className="text-mono-meta text-pink-brand">
								Events Management &amp; Artisan Baking
							</p>
							<h2 className="text-display-section mt-3 text-white">
								Gatherings shaped with soul, craft, and effortless flow.
							</h2>
							<p className="mt-4 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">
								From traditional and white weddings to executive launches and
								sculptural celebration cakes, every detail is directed under one
								roof.
							</p>
							<div className="mt-7">
								<Link to="/about" className="group inline-flex">
									<SplitCtaContent label="About Us" tone="light" />
								</Link>
							</div>
						</Reveal>
					</div>
				</div>
			</section>

			{/* Scroll-Driven Horizontal Studio Ticker */}
			<ScrollTickerBand
				items={[
					"WEDDINGS (TRADITIONAL & WHITE)",
					"BESPOKE CELEBRATION BAKING",
					"CORPORATE GALAS & LAUNCHES",
					"SPECIAL TRAININGS & WORKSHOPS",
					"COHORT-BASED ACADEMY",
					"EVENT CATEGORIES",
				]}
			/>

			{/* 3. Gallery-White Split Hairline Overview (The Drake Editorial Split) */}
			<section className="border-y border-border-subtle bg-canvas">
				<div className="mx-auto grid max-w-[1440px] divide-y divide-border-subtle lg:grid-cols-2 lg:divide-x lg:divide-y-0">
					<Reveal
						direction="up"
						className="flex flex-col justify-between gap-8 px-6 py-14 sm:px-10 lg:px-14 lg:py-20"
					>
						<div className="space-y-4">
							<p className="text-mono-meta text-purple-brand">
								01 • Event Categories
							</p>
							<h2 className="text-display-section text-ink">
								Full-Service Event Production.
							</h2>
							<p className="max-w-lg text-base leading-relaxed text-ink-secondary">
								Structured expertise across weddings, birthdays, corporate
								galas, church gatherings, conferences, concerts, proposals,
								product launches, award ceremonies, and cultural events.
							</p>
						</div>
						<Link to="/services" className="group self-start">
							<SplitCtaContent label="Explore Categories" tone="dark" />
						</Link>
					</Reveal>

					<Reveal
						direction="up"
						delay={0.12}
						className="flex flex-col justify-between gap-8 px-6 py-14 sm:px-10 lg:px-14 lg:py-20"
					>
						<div className="space-y-4">
							<p className="text-mono-meta text-pink-vivid">
								02 • Baking Studio &amp; Academy
							</p>
							<h2 className="text-display-section text-ink">
								Bespoke Cakes &amp; Cohort Learning.
							</h2>
							<p className="max-w-lg text-base leading-relaxed text-ink-secondary">
								Sculptural tiered cakes conceived alongside your floral and
								venue story — plus guest-accessible workshops and structured
								online cohorts with verified certificates.
							</p>
						</div>
						<Link to="/courses" className="group self-start">
							<SplitCtaContent label="Explore Academy" tone="dark" />
						</Link>
					</Reveal>
				</div>
			</section>

			{/* 4. Deep Plum-Purple Color-Blocked Band (The Drake Hospitality Showcase) */}
			<section className="bg-purple-deep px-4 py-20 text-white sm:px-6 lg:px-8 lg:py-24">
				<div className="mx-auto max-w-[1440px]">
					<div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-10 lg:flex-row lg:items-end">
						<div className="space-y-3">
							<p className="text-mono-meta text-pink-brand">
								Discover Our Services
							</p>
							<WordBoxHeading
								words={["Signature", "Celebrations"]}
								className="text-display-section"
							/>
						</div>
						<Link to="/services" className="group self-start lg:self-end">
							<SplitCtaContent label="Explore Categories" tone="light" />
						</Link>
					</div>

					<div className="mt-10 grid gap-8 lg:grid-cols-2">
						<Link
							to="/services/$categorySlug"
							params={{ categorySlug: "weddings-traditional-and-white" }}
							className="group relative block overflow-hidden bg-stage"
						>
							<ImageReveal
								src="/images/hero-luxury-bright.jpg"
								alt="Luxury traditional and white wedding reception styling"
								className="aspect-4/3 w-full"
								imgClassName="transition-transform duration-700 group-hover:scale-105"
							/>
							<div className="absolute inset-0 bg-black/22 transition-colors group-hover:bg-black/32" />
							<div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4">
								<div className="space-y-2.5">
									<span className="text-mono-meta inline-block bg-stage px-3 py-1 text-white">
										Weddings • Traditional &amp; White
									</span>
									<WordBoxHeading
										as="h3"
										words={["Weddings &", "Milestones"]}
										className="text-heading-section"
									/>
								</div>
								<span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white bg-white/10 text-white backdrop-blur-xs transition-colors group-hover:bg-pink-brand group-hover:border-pink-brand group-hover:text-ink">
									<ArrowUpRight className="size-4" />
								</span>
							</div>
						</Link>

						<Link
							to="/services/$categorySlug"
							params={{ categorySlug: "corporate-events" }}
							className="group relative block overflow-hidden bg-stage"
						>
							<ImageReveal
								src="/images/story-corporate.jpg"
								alt="Executive corporate gala and product launch evening"
								className="aspect-4/3 w-full"
								imgClassName="transition-transform duration-700 group-hover:scale-105"
								delay={0.12}
							/>
							<div className="absolute inset-0 bg-black/22 transition-colors group-hover:bg-black/32" />
							<div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4">
								<div className="space-y-2.5">
									<span className="text-mono-meta inline-block bg-stage px-3 py-1 text-white">
										Corporate • Launches • Conferences
									</span>
									<WordBoxHeading
										as="h3"
										words={["Corporate &", "Productions"]}
										className="text-heading-section"
									/>
								</div>
								<span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white bg-white/10 text-white backdrop-blur-xs transition-colors group-hover:bg-pink-brand group-hover:border-pink-brand group-hover:text-ink">
									<ArrowUpRight className="size-4" />
								</span>
							</div>
						</Link>
					</div>
				</div>
			</section>

			{/* 5. Cédric Grolet Borderless 3-Column Craft Triptych (Quiet Gallery Luxury) */}
			<section className="bg-canvas px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
				<div className="mx-auto max-w-[1440px]">
					<div className="mx-auto max-w-2xl text-center">
						<p className="text-mono-meta text-ink-muted">
							Selected Works &amp; Patisserie
						</p>
						<h2 className="text-display-section mt-3 text-ink">
							Quiet Craft, Unmistakable Detail.
						</h2>
					</div>

					{/* Pure square-edged borderless gallery prints with staggered scroll reveal */}
					<StaggerGroup className="mt-14 grid gap-4 md:grid-cols-3">
						{CRAFT_TRIPTYCH.map((item, idx) => (
							<StaggerItem key={item.id}>
								<button
									type="button"
									onClick={() => setLightboxIndex(idx)}
									className="group w-full text-center cursor-pointer"
								>
									<div className="aspect-4/5 w-full overflow-hidden bg-editorial">
										{item.imageUrl && (
											<ImageReveal
												src={item.imageUrl}
												alt={item.title}
												className="h-full w-full"
												imgClassName="transition-transform duration-700 group-hover:scale-105"
												delay={idx * 0.1}
											/>
										)}
									</div>
									<div className="mt-4 space-y-1">
										<p className="text-mono-meta text-ink-muted">
											{item.category}
										</p>
										<h3 className="text-base font-bold tracking-tight text-ink transition-colors group-hover:text-purple-brand">
											{item.title}
										</h3>
									</div>
								</button>
							</StaggerItem>
						))}
					</StaggerGroup>

					<div className="mt-12 flex justify-center">
						<Link to="/works" className="group">
							<SplitCtaContent label="View Full Portfolio" tone="dark" />
						</Link>
					</div>

					<MediaLightbox
						items={CRAFT_TRIPTYCH}
						activeIndex={lightboxIndex}
						onClose={() => setLightboxIndex(null)}
						onSelect={setLightboxIndex}
					/>
				</div>
			</section>

			{/* 6. Editorial Blush-Pink Band (#what-nachee-does — The Drake Second Color Band) */}
			<section
				id="what-nachee-does"
				className="bg-pink-soft px-4 py-20 text-ink sm:px-6 lg:px-8 lg:py-24"
			>
				<div className="mx-auto max-w-[1440px]">
					<div className="flex flex-col justify-between gap-6 border-b border-ink/15 pb-10 lg:flex-row lg:items-end">
						<div className="space-y-3">
							<p className="text-mono-meta text-purple-deep">
								What Nachee Does
							</p>
							<WordBoxHeading
								words={["Baking", "Studio &", "Academy"]}
								className="text-display-section"
							/>
						</div>
						<Link to="/consult" className="group self-start lg:self-end">
							<SplitCtaContent label="Book a Consultation" tone="dark" />
						</Link>
					</div>

					<div className="mt-10 grid gap-8 lg:grid-cols-2">
						<Link
							to="/consult"
							className="group relative block overflow-hidden bg-canvas"
						>
							<div className="aspect-4/3 w-full overflow-hidden">
								<img
									src="/images/editorial-cake-bright.jpg"
									alt="Sculptural three-tier white celebration cake with blush florals"
									loading="lazy"
									className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
								/>
							</div>
							<div className="flex items-end justify-between gap-4 border-t border-ink/15 bg-canvas p-6">
								<div className="space-y-1.5">
									<p className="text-mono-meta text-purple-brand">
										Bespoke Patisserie
									</p>
									<h3 className="text-heading-card text-ink">
										Sculptural Wedding &amp; Milestone Cakes
									</h3>
									<p className="text-sm text-ink-muted">
										Conceived alongside your floral palette, menu, and guest
										count.
									</p>
								</div>
								<span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-ink text-ink transition-colors group-hover:bg-purple-deep group-hover:border-purple-deep group-hover:text-white">
									<ArrowRight className="size-4" />
								</span>
							</div>
						</Link>

						<Link
							to="/courses"
							className="group relative block overflow-hidden bg-canvas"
						>
							<div className="aspect-4/3 w-full overflow-hidden">
								<img
									src="/images/story-studio.jpg"
									alt="Nachee Events baking and event production training studio"
									loading="lazy"
									className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
								/>
							</div>
							<div className="flex items-end justify-between gap-4 border-t border-ink/15 bg-canvas p-6">
								<div className="space-y-1.5">
									<p className="text-mono-meta text-purple-brand">
										Cohort-Based Learning
									</p>
									<h3 className="text-heading-card text-ink">
										Nachee Events Cohort Courses
									</h3>
									<p className="text-sm text-ink-muted">
										Private HD lessons, pinned curricula, and verified PDF
										certificates.
									</p>
								</div>
								<span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-ink text-ink transition-colors group-hover:bg-purple-deep group-hover:border-purple-deep group-hover:text-white">
									<ArrowRight className="size-4" />
								</span>
							</div>
						</Link>
					</div>
				</div>
			</section>

			{/* 7. What's On — Horizontal Peeking Events Carousel (The Drake Signature Pattern) */}
			<section className="bg-canvas px-4 py-24 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-[1440px]">
					<div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
						<div className="space-y-3">
							<p className="text-mono-meta text-purple-brand">
								Special Events &amp; Trainings
							</p>
							<WordBoxHeading
								words={["What's", "On"]}
								className="text-display-section"
								tileClassName="bg-editorial"
							/>
						</div>

						<div className="flex flex-wrap items-center gap-3">
							<Link to="/events" className="group">
								<SplitCtaContent label="View All Events" tone="dark" />
							</Link>
							<div className="hidden items-center gap-2 sm:flex">
								<button
									type="button"
									onClick={() => scrollEvents(-1)}
									aria-label="Scroll events left"
									className="inline-flex size-11 items-center justify-center rounded-full border border-ink text-ink transition-colors hover:bg-ink hover:text-white cursor-pointer"
								>
									<ArrowLeft className="size-4" />
								</button>
								<button
									type="button"
									onClick={() => scrollEvents(1)}
									aria-label="Scroll events right"
									className="inline-flex size-11 items-center justify-center rounded-full border border-ink text-ink transition-colors hover:bg-ink hover:text-white cursor-pointer"
								>
									<ArrowRight className="size-4" />
								</button>
							</div>
						</div>
					</div>

					<div ref={carouselRef} className="nachee-carousel mt-12">
						{WHATS_ON_EVENTS.map((event) => (
							<article
								key={event.id}
								className="flex w-[84vw] max-w-[26rem] flex-col justify-between border-r border-border-subtle pr-5 sm:w-[25rem]"
							>
								<div>
									<div className="relative aspect-16/10 w-full overflow-hidden bg-editorial">
										<img
											src={event.image}
											alt={event.title}
											loading="lazy"
											className="h-full w-full object-cover"
										/>
										<div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
											{event.tags.map((tag) => (
												<span
													key={tag}
													className="text-mono-meta bg-canvas px-2.5 py-1 text-ink"
												>
													{tag}
												</span>
											))}
										</div>
									</div>

									<h3 className="text-heading-card mt-5 text-ink">
										{event.title}
									</h3>

									<div className="mt-4 grid grid-cols-12 gap-3 border-t border-border-subtle pt-4">
										<p className="text-mono-meta col-span-5 whitespace-pre-line text-ink-muted">
											{event.meta}
										</p>
										<p className="col-span-7 text-xs leading-relaxed text-ink-secondary">
											{event.summary}
										</p>
									</div>
								</div>

								<div className="mt-6">
									<Link to="/events" className="group inline-flex">
										<SplitCtaContent label="View" tone="dark" />
									</Link>
								</div>
							</article>
						))}
					</div>
				</div>
			</section>

			{/* 8. Structured Hairline Studio Directory + FAQs (The Drake Contact Us Pattern) */}
			<section className="border-t border-border-subtle bg-editorial px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
				<div className="mx-auto max-w-[1440px]">
					<Reveal className="max-w-2xl space-y-2">
						<p className="text-mono-meta text-purple-brand">
							Direct Studio Directory
						</p>
						<h2 className="text-display-section text-ink">
							How Can We Host You?
						</h2>
					</Reveal>

					<div className="mt-10">
						<AnimatedRule />
						<StaggerGroup className="divide-y divide-border-subtle border-b border-border-subtle">
							{STUDIO_DIRECTORY.map((row) => (
								<StaggerItem key={row.department}>
									<div className="grid gap-4 py-6 lg:grid-cols-12 lg:items-center">
										<p className="text-mono-meta text-ink lg:col-span-4">
											{row.department}
										</p>
										<p className="text-sm text-ink-secondary lg:col-span-5">
											{row.detail}
										</p>
										<div className="lg:col-span-3 lg:flex lg:justify-end">
											<Link to={row.to} className="group inline-flex">
												<SplitCtaContent label={row.action} tone="dark" />
											</Link>
										</div>
									</div>
								</StaggerItem>
							))}
						</StaggerGroup>
					</div>

					{/* Compact Editorial FAQs */}
					<div className="mx-auto mt-20 max-w-4xl">
						<p className="text-mono-meta text-center text-purple-brand">
							Before We Begin
						</p>
						<h2 className="text-heading-section mt-2 text-center text-ink">
							Frequently Asked Questions
						</h2>
						<Accordion type="single" collapsible className="mt-8">
							{HOME_FAQS.map((item, idx) => (
								<AccordionItem key={item.q} value={`faq-${idx}`}>
									<AccordionTrigger>{item.q}</AccordionTrigger>
									<AccordionContent>{item.a}</AccordionContent>
								</AccordionItem>
							))}
						</Accordion>
					</div>
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/")({
	component: HomePage,
});
