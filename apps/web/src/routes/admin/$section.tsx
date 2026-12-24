import { StateView } from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";

function AdminSectionShellPage() {
	const { section } = Route.useParams();
	const title = section.charAt(0).toUpperCase() + section.slice(1);

	return (
		<div className="space-y-6">
			<div className="border-b border-border-subtle pb-5">
				<p className="text-mono-meta text-purple-brand">Studio Module</p>
				<h1 className="text-heading-section mt-1 text-ink">{title}</h1>
				<p className="mt-1 text-sm text-ink-muted">
					Responsive workspace ready for vertical slice implementation.
				</p>
			</div>
			<div className="border border-border-subtle bg-canvas p-6">
				<StateView
					variant="pending"
					title={`${title} Management Module`}
					description="CRUD tables, mobile card views, RBAC checks, audit logging, and event-driven invalidation land in its assigned phase."
				/>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/admin/$section")({
	component: AdminSectionShellPage,
});
