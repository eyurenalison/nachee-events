import {
	StateView,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";

const STATUS_METRICS = [
	{ label: "Event Categories", value: "15", note: "Seeded & CMS-managed" },
	{ label: "Admin Auth", value: "RBAC + MFA", note: "Deny-by-default active" },
	{ label: "Public Cache", value: "Event-Driven", note: "Zero DB polling" },
	{ label: "MVP Scope", value: "No Shop", note: "Events, Baking & Academy" },
] as const;

const SHELL_MODULES = [
	{
		module: "CMS Pages, Works & Gallery",
		phase: "Phase 4",
		status: "Next Up",
		caching: "Event-driven R2 projection",
	},
	{
		module: "Enquiries, Bookings & Payments",
		phase: "Phase 5",
		status: "Planned",
		caching: "Authoritative DB + Outbox",
	},
	{
		module: "Special Events & Form Builder",
		phase: "Phase 6",
		status: "Planned",
		caching: "Immutable form versions",
	},
	{
		module: "Courses, Cohorts & Media HLS",
		phase: "Phase 7",
		status: "Planned",
		caching: "Private R2 signed leases",
	},
] as const;

function AdminDashboardPage() {
	return (
		<div className="space-y-8">
			<div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end">
				<div className="space-y-1">
					<p className="text-mono-meta text-purple-brand">
						Nachee Studio Operations
					</p>
					<h1 className="text-heading-section text-ink">
						Operational Dashboard
					</h1>
					<p className="text-sm text-ink-muted">
						Manual refresh only — zero background database polling.
					</p>
				</div>
				<button
					type="button"
					className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-ink bg-canvas px-4 text-ink transition-colors hover:bg-purple-deep hover:border-purple-deep hover:text-white cursor-pointer"
				>
					<RefreshCw className="size-3.5" aria-hidden="true" />
					<span>Refresh Summary</span>
				</button>
			</div>

			{/* Architectural 4-Column Status Strip */}
			<div className="grid border-l border-t border-border-subtle bg-canvas sm:grid-cols-2 lg:grid-cols-4">
				{STATUS_METRICS.map((item) => (
					<div
						key={item.label}
						className="border-b border-r border-border-subtle p-5"
					>
						<p className="text-mono-meta text-ink-muted">{item.label}</p>
						<p className="font-display mt-2 text-2xl font-bold tracking-tight text-ink">
							{item.value}
						</p>
						<p className="mt-1 text-xs text-ink-secondary">{item.note}</p>
					</div>
				))}
			</div>

			<Tabs defaultValue="overview">
				<TabsList>
					<TabsTrigger value="overview">Module Readiness</TabsTrigger>
					<TabsTrigger value="states">UI State Variants</TabsTrigger>
				</TabsList>

				<TabsContent value="overview" className="mt-4 space-y-4">
					<div className="hidden border border-border-subtle bg-canvas md:block">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Module</TableHead>
									<TableHead>Target Phase</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Architecture Rule</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{SHELL_MODULES.map((row) => (
									<TableRow key={row.module}>
										<TableCell className="font-semibold text-ink">
											{row.module}
										</TableCell>
										<TableCell className="text-mono-meta text-ink-muted">
											{row.phase}
										</TableCell>
										<TableCell>
											<span className="text-mono-meta inline-block bg-pink-soft px-2.5 py-1 text-purple-deep">
												{row.status}
											</span>
										</TableCell>
										<TableCell className="text-sm text-ink-secondary">
											{row.caching}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>

					<div className="grid gap-3 md:hidden">
						{SHELL_MODULES.map((row) => (
							<div
								key={row.module}
								className="border border-border-subtle bg-canvas p-4"
							>
								<div className="flex items-center justify-between gap-2">
									<p className="font-semibold text-ink">{row.module}</p>
									<span className="text-mono-meta bg-pink-soft px-2 py-0.5 text-purple-deep">
										{row.phase}
									</span>
								</div>
								<p className="mt-1.5 text-xs text-ink-secondary">
									{row.caching}
								</p>
							</div>
						))}
					</div>
				</TabsContent>

				<TabsContent value="states" className="mt-4 grid gap-4 md:grid-cols-2">
					<div className="border border-border-subtle bg-canvas p-6">
						<p className="text-mono-meta mb-4 text-ink-muted">
							Loading Skeleton State
						</p>
						<StateView variant="loading" title="Loading sample" />
					</div>
					<div className="border border-border-subtle bg-canvas p-6">
						<p className="text-mono-meta mb-4 text-ink-muted">
							Access Denied State
						</p>
						<StateView
							variant="denied"
							title="Permission Required"
							description="Server RBAC and MFA guard all admin mutations."
						/>
					</div>
				</TabsContent>
			</Tabs>
		</div>
	);
}

export const Route = createFileRoute("/admin/")({
	component: AdminDashboardPage,
});
