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
import { ShieldCheck } from "lucide-react";

const RBAC_ROLES = [
	{
		code: "super_admin",
		name: "Super Administrator",
		mfa: "Mandatory",
		scope: "Full system, RBAC, finance, and audit",
	},
	{
		code: "admin",
		name: "Administrator",
		mfa: "Mandatory",
		scope: "CMS, events, courses, cohorts, bookings",
	},
	{
		code: "content_editor",
		name: "Content Editor",
		mfa: "Mandatory",
		scope: "Pages, services, works, FAQs, legal drafts/publish",
	},
	{
		code: "finance_manager",
		name: "Finance Manager",
		mfa: "Mandatory",
		scope: "Payments, reconciliations, audited refunds",
	},
	{
		code: "support_agent",
		name: "Support Agent",
		mfa: "Mandatory",
		scope: "Enquiries, learner support, audited session transfers",
	},
] as const;

function AdminUsersAndRbacPage() {
	return (
		<div className="space-y-8">
			<div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end">
				<div className="space-y-1">
					<p className="text-mono-meta text-purple-brand">
						Identity &amp; Governance
					</p>
					<h1 className="text-heading-section text-ink">
						Users, Roles &amp; Audit Trail
					</h1>
					<p className="text-sm text-ink-muted">
						Server-enforced RBAC, mandatory staff MFA, and append-only redacted
						audit logs.
					</p>
				</div>
				<span className="text-mono-meta inline-flex items-center gap-1.5 bg-purple-deep px-3 py-2 text-white">
					<ShieldCheck className="size-3.5 text-pink-brand" />
					Deny-by-Default Active
				</span>
			</div>

			<Tabs defaultValue="roles">
				<TabsList>
					<TabsTrigger value="roles">Roles &amp; MFA</TabsTrigger>
					<TabsTrigger value="users">Staff &amp; Learners</TabsTrigger>
					<TabsTrigger value="audit">Audit Log</TabsTrigger>
				</TabsList>

				<TabsContent value="roles" className="mt-4 space-y-4">
					<div className="hidden border border-border-subtle bg-canvas md:block">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Role</TableHead>
									<TableHead>Code</TableHead>
									<TableHead>MFA Policy</TableHead>
									<TableHead>Scope</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{RBAC_ROLES.map((role) => (
									<TableRow key={role.code}>
										<TableCell className="font-semibold text-ink">
											{role.name}
										</TableCell>
										<TableCell className="font-mono text-xs text-ink-muted">
											{role.code}
										</TableCell>
										<TableCell>
											<span className="text-mono-meta bg-pink-soft px-2.5 py-1 text-purple-deep">
												{role.mfa}
											</span>
										</TableCell>
										<TableCell className="text-sm text-ink-secondary">
											{role.scope}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>

					<div className="grid gap-3 md:hidden">
						{RBAC_ROLES.map((role) => (
							<div
								key={role.code}
								className="border border-border-subtle bg-canvas p-4"
							>
								<div className="flex items-center justify-between gap-2">
									<p className="font-semibold text-ink">{role.name}</p>
									<span className="text-mono-meta bg-pink-soft px-2 py-0.5 text-purple-deep">
										{role.mfa}
									</span>
								</div>
								<p className="mt-1.5 text-xs text-ink-secondary">
									{role.scope}
								</p>
							</div>
						))}
					</div>
				</TabsContent>

				<TabsContent value="users" className="mt-4">
					<div className="border border-border-subtle bg-canvas p-6">
						<StateView
							variant="empty"
							title="Staff & Learner Directory"
							description="Backed by GET /v1/admin/users and POST /v1/admin/users/:userId/roles with admin MFA verification."
						/>
					</div>
				</TabsContent>

				<TabsContent value="audit" className="mt-4">
					<div className="border border-border-subtle bg-canvas p-6">
						<StateView
							variant="empty"
							title="Append-Only Operational Audit Log"
							description="Records actor, role, action, target, request ID, and redacted changes from GET /v1/admin/audit."
						/>
					</div>
				</TabsContent>
			</Tabs>
		</div>
	);
}

export const Route = createFileRoute("/admin/users")({
	component: AdminUsersAndRbacPage,
});
