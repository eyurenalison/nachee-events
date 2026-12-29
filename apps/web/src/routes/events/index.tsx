import {
	Breadcrumbs,
	PaginationBar,
	SplitCtaContent,
	usePagination,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowUpRight,
	Calendar,
	MapPin,
	MessageCircle,
	Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import { usePageSeo } from "@/lib/api";
import { useEventsStore } from "@/stores/events-store";

function EventsIndexPage() {
	const events = useEventsStore((s) => s.events);
	const [timeframe, setTimeframe] = useState<"upcoming" | "past">("upcoming");
	const [modeFilter, setModeFilter] = useState<string>("all");

	usePageSeo({
		title: "Special Events & Trainings | Nachee Events",
		description:
			"Register for upcoming Nachee Events workshops, baking masterclasses, and live showcases — no account required.",
		canonicalPath: "/events",
	});

	const published = useMemo(() => {
		return events.filter((e) => {
			if (e.status !== "published") return false;
			const matchesTime = timeframe === "past" ? Boolean(e.isPast) : !e.isPast;
			const matchesMode = modeFilter === "all" || e.mode === modeFilter;
			return matchesTime && matchesMode;
		});
	}, [events, timeframe, modeFilter]);

	const pagination = usePagination(published, 6);

	return (
		<div className="bg-canvas text-ink">
			<section className="border-b border-border-subtle bg-editorial px-4 pb-10 pt-8 sm:px-6 lg:px-8 lg:pb-14 lg:pt-12">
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

					<div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
						<div className="max-w-3xl space-y-3">
							<p className="text-mono-meta text-purple-brand">
								Workshops • Masterclasses • Live Showcases
							</p>
							<WordBoxHeading
								as="h1"
								words={["Special", "Events", "& Trainings"]}
								className="text-display-section"
							/>
							<p className="max-w-2xl text-base leading-relaxed text-ink-secondary">
								Register directly for upcoming free and paid studio sessions —
								no account needed. Looking to hire us for your own celebration?
								Visit{" "}
								<Link
									to="/services"
									className="font-semibold text-purple-brand underline"
								>
									Services
								</Link>{" "}
								or{" "}
								<Link
									to="/consult"
									className="font-semibold text-purple-brand underline"
								>
									Book a Consultation
								</Link>
								.
							</p>
						</div>

						<div className="flex flex-wrap gap-2">
							{(["upcoming", "past"] as const).map((tf) => (
								<button
									key={tf}
									type="button"
									onClick={() => {
										setTimeframe(tf);
										pagination.setPage(1);
									}}
									className={`text-mono-meta min-h-11 border px-4 uppercase cursor-pointer ${
										timeframe === tf
											? "border-purple-deep bg-purple-deep text-white"
											: "border-ink bg-canvas text-ink hover:bg-blush"
									}`}
								>
									{tf}
								</button>
							))}
						</div>
					</div>

					{/* Mode Filter Bar */}
					<div className="mt-6 flex flex-wrap gap-2">
						{(
							[
								{ id: "all", label: "All Modes" },
								{ id: "in_person", label: "In-Person" },
								{ id: "virtual", label: "Virtual" },
								{ id: "hybrid", label: "Hybrid" },
							] as const
						).map((m) => (
							<button
								key={m.id}
								type="button"
								onClick={() => {
									setModeFilter(m.id);
									pagination.setPage(1);
								}}
								className={`text-mono-meta min-h-10 border px-3.5 text-xs cursor-pointer ${
									modeFilter === m.id
										? "border-purple-deep bg-purple-deep text-white"
										: "border-border-subtle bg-canvas text-ink hover:border-ink"
								}`}
							>
								{m.label}
							</button>
						))}
					</div>
				</div>
			</section>

			<section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
				{pagination.pageItems.length === 0 ? (
					<div className="border border-border-subtle bg-editorial p-10 text-center">
						<p className="text-heading-card text-ink">
							No {timeframe} events match this filter
						</p>
						<p className="mt-2 text-sm text-ink-muted">
							Check back soon or reach out for private studio workshops.
						</p>
						<div className="mt-5 flex justify-center">
							<Link to="/consult" className="group">
								<SplitCtaContent label="Enquire About Trainings" tone="dark" />
							</Link>
						</div>
					</div>
				) : (
					<>
						<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
							{pagination.pageItems.map((evt) => {
								const seatsLeft = Math.max(0, evt.capacity - evt.seatsReserved);
								const waUrl = `https://wa.me/234185238828?text=${encodeURIComponent(
									`Hello Nachee Events, I have a question about the upcoming event: ${evt.title}.`,
								)}`;

								return (
									<article
										key={evt.id}
										className="flex flex-col border border-border-subtle bg-canvas"
									>
										<div className="relative aspect-16/10 overflow-hidden bg-editorial">
											<img
												src={evt.coverImageUrl}
												alt={evt.title}
												loading="lazy"
												className="h-full w-full object-cover"
											/>
											<span className="text-mono-meta absolute left-3 top-3 bg-purple-deep px-2.5 py-1 text-white">
												{evt.isFree
													? "FREE"
													: formatMinorCurrency(evt.priceMinor, evt.currency)}
											</span>
											<span className="text-mono-meta absolute right-3 top-3 bg-canvas/95 px-2.5 py-1 text-ink">
												{evt.mode.replace("_", " ")}
											</span>
										</div>

										<div className="flex flex-1 flex-col justify-between p-5">
											<div className="space-y-2.5">
												<p className="text-mono-meta text-purple-brand">
													{evt.category}
												</p>
												<h2 className="text-heading-card text-ink">
													<Link
														to="/events/$slug"
														params={{ slug: evt.slug }}
														className="hover:text-purple-brand hover:underline"
													>
														{evt.title}
													</Link>
												</h2>
												<p className="line-clamp-2 text-sm text-ink-secondary">
													{evt.summary}
												</p>

												<div className="space-y-1.5 pt-2 text-xs text-ink-muted">
													<p className="flex items-center gap-2">
														<Calendar className="size-3.5 text-purple-brand" />
														{evt.eventDateLabel}
													</p>
													<p className="flex items-center gap-2">
														<MapPin className="size-3.5 text-purple-brand" />
														{evt.venueLocation}
													</p>
													<p className="flex items-center gap-2">
														<Users className="size-3.5 text-purple-brand" />
														{seatsLeft} of {evt.capacity} seats remaining
													</p>
												</div>
											</div>

											<div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
												<Link
													to="/events/$slug"
													params={{ slug: evt.slug }}
													className="text-mono-meta inline-flex min-h-10 items-center gap-1.5 bg-purple-deep px-4 text-white hover:bg-ink"
												>
													<span>
														{evt.isFree ? "Register Free" : "Register Now"}
													</span>
													<ArrowUpRight className="size-3.5" />
												</Link>

												<a
													href={waUrl}
													target="_blank"
													rel="noopener noreferrer"
													className="text-mono-meta inline-flex min-h-10 items-center gap-1 text-purple-brand hover:underline"
												>
													<MessageCircle className="size-3.5" />
													<span>Enquire</span>
												</a>
											</div>
										</div>
									</article>
								);
							})}
						</div>

						<div className="mt-10 border border-border-subtle">
							<PaginationBar
								page={pagination.page}
								totalItems={pagination.totalItems}
								pageSize={pagination.pageSize}
								onPageChange={pagination.setPage}
								onPageSizeChange={pagination.setPageSize}
								itemLabel="events"
							/>
						</div>
					</>
				)}
			</section>
		</div>
	);
}

export const Route = createFileRoute("/events/")({
	component: EventsIndexPage,
});
