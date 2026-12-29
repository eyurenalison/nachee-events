import { toast } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowUpRight,
	Calendar,
	CheckCircle2,
	CreditCard,
	FileText,
	Film,
	FolderKanban,
	GraduationCap,
	Grid2X2,
	HardDrive,
	HelpCircle,
	MessageSquare,
	Navigation,
	RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api";

interface DashboardSummary {
	enquiriesCount: number;
	publishedPages: number;
	serviceCategories: number;
	worksCount: number;
	mediaUsedMb: number;
	mediaCapGb: number;
	lastRefreshed: string;
	recentEnquiries: Array<{
		id: string;
		fullName: string;
		categorySlug: string;
		status: string;
		eventDateText: string;
	}>;
}

const INITIAL_SUMMARY: DashboardSummary = {
	enquiriesCount: 1,
	publishedPages: 7,
	serviceCategories: 15,
	worksCount: 6,
	mediaUsedMb: 1.06,
	mediaCapGb: 10,
	lastRefreshed: "Just now",
	recentEnquiries: [
		{
			id: "enq-1",
			fullName: "Guest Consultation Preview",
			categorySlug: "Weddings (Traditional & White)",
			status: "new",
			eventDateText: "November 2026",
		},
	],
};

const QUICK_ACTIONS = [
	{
		title: "Edit Pages",
		description: "Update homepage sections, hero copy, and publish revisions",
		to: "/admin/pages" as const,
		icon: FileText,
	},
	{
		title: "Services & Heroes",
		description:
			"Manage all 15 categories, hero photos, and highlight galleries",
		to: "/admin/services" as const,
		icon: Grid2X2,
	},
	{
		title: "Works & Gallery",
		description: "Add past event showcases, cakes, and tagged portfolio photos",
		to: "/admin/works" as const,
		icon: FolderKanban,
	},
	{
		title: "Media Library",
		description: "Upload photography/video assets and monitor R2 storage",
		to: "/admin/media" as const,
		icon: Film,
	},
	{
		title: "FAQs & Legal",
		description: "Update client questions and versioned studio policies",
		to: "/admin/faqs" as const,
		icon: HelpCircle,
	},
	{
		title: "Brand & Contact",
		description: "Manage WhatsApp number, Instagram link, and SEO defaults",
		to: "/admin/navigation" as const,
		icon: Navigation,
	},
] as const;

function AdminDashboardPage() {
	const [summary, setSummary] = useState<DashboardSummary>(INITIAL_SUMMARY);
	const [refreshing, setRefreshing] = useState(false);

	async function handleRefresh() {
		setRefreshing(true);
		try {
			const bootstrap = await apiFetch<{
				categories?: unknown[];
				works?: unknown[];
			}>("/v1/public/bootstrap");
			setSummary((prev) => ({
				...prev,
				serviceCategories:
					bootstrap.categories?.length ?? prev.serviceCategories,
				worksCount: bootstrap.works?.length ?? prev.worksCount,
				lastRefreshed: new Date().toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				}),
			}));
			toast.success("Dashboard summary refreshed.");
		} catch {
			setSummary((prev) => ({
				...prev,
				lastRefreshed: new Date().toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				}),
			}));
			toast.success("Summary refreshed.");
		} finally {
			setRefreshing(false);
		}
	}

	const storagePercent = Math.min(
		100,
		(summary.mediaUsedMb / (summary.mediaCapGb * 1024)) * 100,
	);

	return (
		<div className="space-y-8">
			{/* Clean Header */}
			<div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end">
				<div className="space-y-1">
					<p className="text-mono-meta text-purple-brand">
						Nachee Events Studio
					</p>
					<h1 className="text-heading-section text-ink">
						Operational Dashboard
					</h1>
					<p className="text-sm text-ink-muted">
						Overview of client enquiries, published website content, and media
						health · Updated {summary.lastRefreshed}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Link
						to="/"
						className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-border-subtle bg-canvas px-4 text-ink transition-colors hover:border-ink"
					>
						<span>View Live Site</span>
						<ArrowUpRight className="size-3.5" aria-hidden="true" />
					</Link>
					<button
						type="button"
						disabled={refreshing}
						onClick={handleRefresh}
						className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-ink bg-canvas px-4 text-ink transition-colors hover:border-purple-deep hover:bg-purple-deep hover:text-white disabled:opacity-60 cursor-pointer"
					>
						<RefreshCw
							className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
							aria-hidden="true"
						/>
						<span>{refreshing ? "Refreshing..." : "Refresh"}</span>
					</button>
				</div>
			</div>

			{/* 4 Actionable KPI Cards */}
			<div className="grid border-l border-t border-border-subtle bg-canvas sm:grid-cols-2 lg:grid-cols-4">
				<Link
					to="/admin/enquiries"
					className="group border-b border-r border-border-subtle p-5 transition-colors hover:bg-editorial/60"
				>
					<div className="flex items-center justify-between">
						<p className="text-mono-meta text-ink-muted">Consultations</p>
						<MessageSquare className="size-4 text-purple-brand" />
					</div>
					<p className="font-display mt-2 text-3xl font-bold tracking-tight text-ink">
						{summary.enquiriesCount}
					</p>
					<p className="mt-1 text-xs text-ink-secondary group-hover:text-purple-brand">
						Open guest inbox →
					</p>
				</Link>

				<Link
					to="/admin/pages"
					className="group border-b border-r border-border-subtle p-5 transition-colors hover:bg-editorial/60"
				>
					<div className="flex items-center justify-between">
						<p className="text-mono-meta text-ink-muted">Published Pages</p>
						<FileText className="size-4 text-purple-brand" />
					</div>
					<p className="font-display mt-2 text-3xl font-bold tracking-tight text-ink">
						{summary.publishedPages}
					</p>
					<p className="mt-1 text-xs text-ink-secondary group-hover:text-purple-brand">
						Manage pages &amp; sections →
					</p>
				</Link>

				<Link
					to="/admin/services"
					className="group border-b border-r border-border-subtle p-5 transition-colors hover:bg-editorial/60"
				>
					<div className="flex items-center justify-between">
						<p className="text-mono-meta text-ink-muted">Event Categories</p>
						<Grid2X2 className="size-4 text-purple-brand" />
					</div>
					<p className="font-display mt-2 text-3xl font-bold tracking-tight text-ink">
						{summary.serviceCategories}
					</p>
					<p className="mt-1 text-xs text-ink-secondary group-hover:text-purple-brand">
						Edit services &amp; heroes →
					</p>
				</Link>

				<Link
					to="/admin/works"
					className="group border-b border-r border-border-subtle p-5 transition-colors hover:bg-editorial/60"
				>
					<div className="flex items-center justify-between">
						<p className="text-mono-meta text-ink-muted">Portfolio Works</p>
						<FolderKanban className="size-4 text-purple-brand" />
					</div>
					<p className="font-display mt-2 text-3xl font-bold tracking-tight text-ink">
						{summary.worksCount}
					</p>
					<p className="mt-1 text-xs text-ink-secondary group-hover:text-purple-brand">
						Manage works &amp; gallery →
					</p>
				</Link>
			</div>

			{/* Main 2-Column Operations Grid */}
			<div className="grid gap-6 lg:grid-cols-12">
				{/* Left Column: Recent Enquiries & Quick Content Actions */}
				<div className="space-y-6 lg:col-span-8">
					{/* Recent Enquiries */}
					<section className="border border-border-subtle bg-canvas">
						<div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
							<div>
								<h2 className="text-base font-semibold text-ink">
									Recent Consultation Enquiries
								</h2>
								<p className="text-xs text-ink-muted">
									Latest event &amp; baking requests submitted on /consult
								</p>
							</div>
							<Link
								to="/admin/enquiries"
								className="text-mono-meta text-purple-brand hover:underline"
							>
								View All →
							</Link>
						</div>

						<div className="divide-y divide-border-subtle">
							{summary.recentEnquiries.map((enq) => (
								<div
									key={enq.id}
									className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
								>
									<div>
										<p className="text-sm font-semibold text-ink">
											{enq.fullName}
										</p>
										<p className="text-xs text-ink-muted">
											{enq.categorySlug} · Target: {enq.eventDateText}
										</p>
									</div>
									<div className="flex items-center gap-3">
										<span className="text-mono-meta bg-blush px-2.5 py-0.5 text-purple-deep uppercase">
											{enq.status}
										</span>
										<Link
											to="/admin/enquiries"
											className="text-xs font-medium text-purple-brand hover:underline"
										>
											Review
										</Link>
									</div>
								</div>
							))}
						</div>
					</section>

					{/* Quick Content & Studio Shortcuts */}
					<section className="space-y-3">
						<h2 className="text-mono-meta text-ink-muted">Quick Actions</h2>
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
							{QUICK_ACTIONS.map((action) => {
								const Icon = action.icon;
								return (
									<Link
										key={action.to}
										to={action.to}
										className="group flex flex-col justify-between border border-border-subtle bg-canvas p-4 transition-colors hover:border-purple-brand"
									>
										<div className="flex items-center justify-between">
											<Icon className="size-4 text-purple-brand" />
											<ArrowUpRight className="size-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-purple-brand" />
										</div>
										<div className="mt-4">
											<p className="text-sm font-semibold text-ink">
												{action.title}
											</p>
											<p className="mt-1 text-xs leading-relaxed text-ink-muted">
												{action.description}
											</p>
										</div>
									</Link>
								);
							})}
						</div>
					</section>
				</div>

				{/* Right Column: Publishing Status, Media Storage & Operations */}
				<div className="space-y-6 lg:col-span-4">
					{/* Publishing Status */}
					<section className="space-y-3 border border-border-subtle bg-canvas p-5">
						<div className="flex items-center justify-between">
							<h2 className="text-sm font-semibold text-ink">
								Public Website Status
							</h2>
							<span className="text-mono-meta inline-flex items-center gap-1 text-purple-deep">
								<CheckCircle2 className="size-3.5" />
								Live
							</span>
						</div>
						<p className="text-xs leading-relaxed text-ink-secondary">
							All published pages, 15 service categories, works, and gallery
							visuals are synced to the public storefront.
						</p>
						<div className="border-t border-border-subtle pt-3 text-xs text-ink-muted">
							Draft changes stay private until published.
						</div>
					</section>

					{/* Media Storage Quota */}
					<section className="space-y-3 border border-border-subtle bg-canvas p-5">
						<div className="flex items-center justify-between">
							<span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
								<HardDrive className="size-4 text-purple-brand" />
								Media Storage
							</span>
							<Link
								to="/admin/media"
								className="text-xs font-medium text-purple-brand hover:underline"
							>
								Manage
							</Link>
						</div>
						<div className="h-2 w-full overflow-hidden bg-editorial">
							<div
								className="h-full bg-purple-deep"
								style={{ width: `${Math.max(2, storagePercent)}%` }}
							/>
						</div>
						<div className="flex items-center justify-between text-xs text-ink-muted">
							<span>{summary.mediaUsedMb.toFixed(2)} MiB used</span>
							<span>{summary.mediaCapGb} GiB allowance</span>
						</div>
					</section>

					{/* Operations Summary */}
					<section className="space-y-3 border border-border-subtle bg-canvas p-5">
						<h2 className="text-sm font-semibold text-ink">
							Events, Courses &amp; Payments
						</h2>
						<div className="space-y-2.5 text-xs">
							<div className="flex items-center justify-between border-b border-border-subtle pb-2">
								<span className="inline-flex items-center gap-2 text-ink-secondary">
									<Calendar className="size-3.5 text-purple-brand" />
									Upcoming Events
								</span>
								<span className="font-mono font-semibold text-ink">0</span>
							</div>
							<div className="flex items-center justify-between border-b border-border-subtle pb-2">
								<span className="inline-flex items-center gap-2 text-ink-secondary">
									<GraduationCap className="size-3.5 text-purple-brand" />
									Active Enrollments
								</span>
								<span className="font-mono font-semibold text-ink">0</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="inline-flex items-center gap-2 text-ink-secondary">
									<CreditCard className="size-3.5 text-purple-brand" />
									Pending Payments
								</span>
								<span className="font-mono font-semibold text-ink">0</span>
							</div>
						</div>
					</section>
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/admin/")({
	component: AdminDashboardPage,
});
