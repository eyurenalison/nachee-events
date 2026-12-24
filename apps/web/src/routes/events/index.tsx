import { Breadcrumbs, SplitCtaContent, WordBoxHeading } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

type EventMode = "All" | "Physical" | "Virtual" | "Hybrid";

const UPCOMING_EVENTS = [
	{
		id: "evt-1",
		title: "Modern Event Styling & Vendor Mastery Workshop",
		mode: "Physical" as const,
		tags: ["PHYSICAL", "WORKSHOP"],
		pricing: "Paid Registration",
		location: "Lagos Studio (Confirmed upon registration)",
		image: "/images/story-wedding.jpg",
		summary:
			"Hands-on tablescape composition, vendor coordination, and live run-of-show walkthrough.",
	},
	{
		id: "evt-2",
		title: "Foundations of Luxury Celebration Cake Design",
		mode: "Hybrid" as const,
		tags: ["HYBRID", "BAKING"],
		pricing: "Free / Open Session",
		location: "In-Person + Private Virtual Link",
		image: "/images/editorial-cake-bright.jpg",
		summary:
			"Live demonstration on clean structural stacking, smooth matte finishes, and floral balance.",
	},
	{
		id: "evt-3",
		title: "Corporate Event Operations & Client Pitch Clinic",
		mode: "Virtual" as const,
		tags: ["VIRTUAL", "CLINIC"],
		pricing: "Free Registration",
		location: "Private Virtual Access Link",
		image: "/images/story-corporate.jpg",
		summary:
			"Practical Q&A on scoping corporate proposals, budgeting, and seamless event-day checklists.",
	},
] as const;

function EventsPublicPage() {
	const [modeFilter, setModeFilter] = useState<EventMode>("All");

	const filtered = useMemo(() => {
		if (modeFilter === "All") return UPCOMING_EVENTS;
		return UPCOMING_EVENTS.filter((e) => e.mode === modeFilter);
	}, [modeFilter]);

	return (
		<div className="bg-canvas text-ink">
			<section className="border-b border-border-subtle bg-editorial px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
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
							{ label: "Events" },
						]}
					/>

					<div className="mt-8 max-w-3xl space-y-4">
						<p className="text-mono-meta text-purple-brand">
							Special Events &amp; Trainings • Guest Registration
						</p>
						<WordBoxHeading
							as="h1"
							words={["What's", "On", "at Nachee"]}
							className="text-display-section"
						/>
						<p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
							Register directly as a guest — no account required. Free events
							confirm immediately; paid events reserve your seat and confirm
							upon verified payment.
						</p>
					</div>

					{/* Architectural 1px-Bordered Mode Filter Bar */}
					<div className="mt-8 flex flex-wrap gap-2">
						{(["All", "Physical", "Virtual", "Hybrid"] as const).map((mode) => (
							<button
								key={mode}
								type="button"
								onClick={() => setModeFilter(mode)}
								className={`text-mono-meta min-h-11 border px-4 py-2 transition-colors cursor-pointer ${
									modeFilter === mode
										? "border-purple-deep bg-purple-deep text-white"
										: "border-ink bg-canvas text-ink hover:bg-blush"
								}`}
							>
								{mode}
							</button>
						))}
					</div>
				</div>
			</section>

			{/* What's On Editorial Cards (The Drake Metadata Split Pattern) */}
			<section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
				<div className="grid gap-10 lg:grid-cols-3">
					{filtered.map((event) => (
						<article
							key={event.id}
							className="flex flex-col justify-between border-b border-border-subtle pb-8"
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

								<h2 className="text-heading-card mt-5 text-ink">
									{event.title}
								</h2>

								<div className="mt-4 grid grid-cols-12 gap-3 border-t border-border-subtle pt-4">
									<div className="text-mono-meta col-span-5 space-y-1.5 text-ink-muted">
										<p className="text-purple-deep">{event.pricing}</p>
										<p>{event.location}</p>
									</div>
									<p className="col-span-7 text-sm leading-relaxed text-ink-secondary">
										{event.summary}
									</p>
								</div>
							</div>

							<div className="mt-7">
								<Link to="/consult" className="group inline-flex">
									<SplitCtaContent label="Enquire" tone="dark" />
								</Link>
							</div>
						</article>
					))}
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/events/")({
	component: EventsPublicPage,
});
