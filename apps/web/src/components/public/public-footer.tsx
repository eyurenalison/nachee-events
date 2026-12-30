import { BrandLogo } from "@nachee/ui";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Camera } from "lucide-react";
import { getCoursesWebUrl } from "@/lib/api";

const FOOTER_PRIMARY = [
	{ label: "Services", to: "/services" as const },
	{ label: "Works Portfolio", to: "/works" as const },
	{ label: "Photo & Video Gallery", to: "/gallery" as const },
	{ label: "Special Events & Trainings", to: "/events" as const },
] as const;

export function PublicFooter() {
	const coursesUrl = getCoursesWebUrl();
	return (
		<footer className="mt-24 bg-stage text-white pb-20 lg:pb-0">
			{/* 50/50 Matte Charcoal Split Footer (The Drake architectural layout) */}
			<div className="mx-auto grid max-w-[1440px] lg:grid-cols-2 lg:divide-x lg:divide-white/15">
				{/* Left Column: Minimal Brand Emblem, Wordmark & Copyright */}
				<div className="flex flex-col justify-between border-b border-white/15 px-6 py-14 sm:px-10 lg:min-h-[34rem] lg:border-b-0 lg:px-14 lg:py-16">
					<p className="text-mono-meta text-pink-brand">
						Nachee Events • Events Management &amp; Bespoke Baking
					</p>

					{/* Minimalist Editorial Statement in Generous Negative Space */}
					<div className="my-12 max-w-md space-y-4">
						<p className="font-editorial text-4xl leading-tight text-pink-brand sm:text-5xl">
							Crafted for gatherings people remember.
						</p>
						<p className="text-sm leading-relaxed text-white/65">
							Weddings, corporate productions, milestone celebrations, bespoke
							tiered cakes, and cohort-based training under one dedicated
							studio.
						</p>
					</div>

					<div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-8">
						<BrandLogo variant="light" className="h-24 sm:h-28" />
						<p className="text-mono-meta text-white/45">
							© {new Date().getFullYear()} Nachee Events
						</p>
					</div>
				</div>

				{/* Right Column: Hairline Primary Links, 2-Col Utility Directory & Contact Grid */}
				<div className="flex flex-col justify-between px-6 py-14 sm:px-10 lg:px-14 lg:py-16">
					<nav
						aria-label="Footer primary navigation"
						className="divide-y divide-white/15 border-b border-white/15"
					>
						{FOOTER_PRIMARY.map((item) => (
							<Link
								key={item.to}
								to={item.to}
								className="group flex min-h-14 items-center justify-between py-3 font-display text-2xl font-bold tracking-tight text-white transition-colors hover:text-pink-brand sm:text-3xl"
							>
								<span>{item.label}</span>
								<ArrowUpRight className="size-5 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-pink-brand" />
							</Link>
						))}
						<a
							href={coursesUrl}
							className="group flex min-h-14 items-center justify-between py-3 font-display text-2xl font-bold tracking-tight text-white transition-colors hover:text-pink-brand sm:text-3xl"
						>
							<span>Courses</span>
							<ArrowUpRight className="size-5 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-pink-brand" />
						</a>
					</nav>

					<div className="mt-8 grid grid-cols-2 gap-6">
						<div className="space-y-1">
							<p className="text-mono-meta mb-2 text-white/45">Studio</p>
							<Link
								to="/about"
								className="text-mono-meta flex min-h-10 items-center text-white/80 hover:text-pink-brand"
							>
								About Us
							</Link>
							<Link
								to="/consult"
								className="text-mono-meta flex min-h-10 items-center text-white/80 hover:text-pink-brand"
							>
								Book Consultation
							</Link>
							<Link
								to="/faqs"
								className="text-mono-meta flex min-h-10 items-center text-white/80 hover:text-pink-brand"
							>
								FAQs
							</Link>
						</div>

						<div className="space-y-1">
							<p className="text-mono-meta mb-2 text-white/45">Policies</p>
							<Link
								to="/legal/$slug"
								params={{ slug: "privacy-policy" }}
								className="text-mono-meta flex min-h-10 items-center text-white/80 hover:text-pink-brand"
							>
								Privacy Policy
							</Link>
							<Link
								to="/legal/$slug"
								params={{ slug: "terms-of-service" }}
								className="text-mono-meta flex min-h-10 items-center text-white/80 hover:text-pink-brand"
							>
								Terms of Service
							</Link>
							<Link
								to="/legal/$slug"
								params={{ slug: "refund-and-cancellation-policy" }}
								className="text-mono-meta flex min-h-10 items-center text-white/80 hover:text-pink-brand"
							>
								Refund Policy
							</Link>
						</div>
					</div>

					{/* Architectural Contact & Social Cell Grid */}
					<div className="mt-10 grid grid-cols-1 divide-y divide-white/15 border border-white/15 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
						<div className="flex flex-col justify-center px-4 py-3.5">
							<span className="text-mono-meta text-white/45">
								Direct Line (Pending Verification)
							</span>
							<span className="mt-1 text-sm font-bold text-white">
								+234185238828
							</span>
						</div>
						<div className="grid grid-cols-2 divide-x divide-white/15">
							<Link
								to="/consult"
								className="text-mono-meta inline-flex min-h-12 items-center justify-center gap-1.5 bg-pink-brand px-3 text-ink transition-colors hover:bg-pink-soft"
							>
								<span>Consult</span>
								<ArrowRight className="size-3.5" />
							</Link>
							<a
								href="https://www.instagram.com/nachee_events/"
								target="_blank"
								rel="noreferrer"
								className="text-mono-meta inline-flex min-h-12 items-center justify-center gap-1.5 px-3 text-white transition-colors hover:bg-white/10"
							>
								<Camera className="size-3.5" />
								<span>Instagram</span>
							</a>
						</div>
					</div>
				</div>
			</div>
		</footer>
	);
}
