import {
	Breadcrumbs,
	EVENT_SERVICE_CATEGORIES,
	Input,
	PaginationBar,
	SERVICE_CATEGORY_GROUPS,
	type ServiceCategoryGroup,
	SplitCtaContent,
	usePagination,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { useMemo, useState } from "react";

function ServicesIndexPage() {
	const [query, setQuery] = useState("");
	const [selectedGroup, setSelectedGroup] = useState<
		ServiceCategoryGroup | "All"
	>("All");

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return EVENT_SERVICE_CATEGORIES.filter((cat) => {
			const matchesGroup =
				selectedGroup === "All" || cat.group === selectedGroup;
			const matchesQuery =
				!q ||
				cat.name.toLowerCase().includes(q) ||
				cat.summary.toLowerCase().includes(q);
			return matchesGroup && matchesQuery;
		});
	}, [query, selectedGroup]);

	const pagination = usePagination(filtered, 15);

	return (
		<div className="bg-canvas text-ink">
			{/* Compact Architectural Editorial Header Band (keeps first cards visible above the fold on mobile) */}
			<section className="border-b border-border-subtle bg-editorial px-4 pb-6 pt-6 sm:px-6 lg:px-8 lg:pb-14 lg:pt-14">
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
							{ label: "Services" },
						]}
					/>

					<div className="mt-5 flex flex-col justify-between gap-5 lg:mt-8 lg:flex-row lg:items-end">
						<div className="max-w-3xl space-y-2.5">
							<p className="text-mono-meta text-purple-brand">
								Event Categories • Events &amp; Bespoke Baking
							</p>
							<h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
								Event Management &amp; Baking
							</h1>
							<p className="hidden max-w-2xl text-base leading-relaxed text-ink-secondary sm:block sm:text-lg">
								Explore our event categories. Select any occasion to view our
								approach, related works, and start a contextual consultation.
							</p>
						</div>

						<div className="relative w-full lg:max-w-sm">
							<Search
								className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
								aria-hidden="true"
							/>
							<Input
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="Filter event categories..."
								aria-label="Filter event categories"
								className="h-11 rounded-xl border-border-subtle bg-canvas pl-10"
							/>
						</div>
					</div>

					{/* Native Swipeable Horizontal Pill Strip on Mobile, Flex Wrap on Desktop */}
					<div className="-mx-4 mt-5 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-7 sm:flex-wrap sm:px-0">
						{(["All", ...SERVICE_CATEGORY_GROUPS] as const).map((group) => {
							const active = selectedGroup === group;

							return (
								<button
									key={group}
									type="button"
									onClick={() => setSelectedGroup(group)}
									className={`min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
										active
											? "border-purple-deep bg-purple-deep text-white shadow-xs"
											: "border-border-subtle bg-canvas text-ink-secondary hover:border-purple-deep/40 hover:text-ink"
									}`}
								>
									{group}
								</button>
							);
						})}
					</div>
				</div>
			</section>

			{/* Crisp Architectural 15-Category Directory Grid */}
			<section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
				<div className="grid border-l border-t border-border-subtle sm:grid-cols-2 lg:grid-cols-3">
					{pagination.pageItems.map((category) => (
						<article
							key={category.id}
							className="group flex flex-col justify-between border-b border-r border-border-subtle bg-canvas p-7 transition-colors hover:bg-editorial/60"
						>
							<div>
								<div className="flex items-center justify-between gap-2">
									<span className="text-mono-meta text-purple-brand">
										{category.group}
									</span>
									<span className="text-mono-meta text-ink-muted">
										{String(category.order).padStart(2, "0")}
									</span>
								</div>
								<h2 className="text-heading-card mt-4 text-ink transition-colors group-hover:text-purple-deep">
									{category.name}
								</h2>
								<p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
									{category.summary}
								</p>
							</div>

							<div className="mt-8 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
								<Link
									to="/services/$categorySlug"
									params={{ categorySlug: category.slug }}
									className="text-mono-meta inline-flex min-h-11 items-center gap-1.5 text-ink hover:text-purple-brand"
								>
									<span>Details</span>
									<ArrowUpRight className="size-3.5" />
								</Link>
								<Link
									to="/consult"
									className="text-mono-meta inline-flex min-h-11 items-center gap-1.5 text-purple-deep hover:text-pink-vivid"
								>
									<span>Consult</span>
									<ArrowRight className="size-3.5" />
								</Link>
							</div>
						</article>
					))}
				</div>

				<div className="mt-6 border border-border-subtle">
					<PaginationBar
						page={pagination.page}
						totalItems={pagination.totalItems}
						pageSize={pagination.pageSize}
						onPageChange={pagination.setPage}
						onPageSizeChange={pagination.setPageSize}
						pageSizeOptions={[6, 9, 15]}
						itemLabel="categories"
					/>
				</div>

				{/* Bottom Editorial CTA Strip */}
				<div className="mt-16 flex flex-col justify-between gap-6 bg-pink-soft p-8 sm:p-12 lg:flex-row lg:items-center">
					<div className="space-y-2">
						<p className="text-mono-meta text-purple-deep">
							Bespoke Event &amp; Baking Proposal
						</p>
						<h2 className="text-heading-section text-ink">
							Planning a celebration across multiple categories?
						</h2>
					</div>
					<Link
						to="/consult"
						className="group shrink-0 self-start lg:self-auto"
					>
						<SplitCtaContent label="Book a Consultation" tone="dark" />
					</Link>
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/services/")({
	component: ServicesIndexPage,
});
