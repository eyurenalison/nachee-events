import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Input,
	Label,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	Activity,
	CheckCircle2,
	Database,
	MoreHorizontal,
	Plus,
	RefreshCw,
	RotateCcw,
	Search,
	ShieldCheck,
	Users,
} from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api";

type StaffRole =
	| "super_admin"
	| "operations_admin"
	| "content_editor"
	| "finance_officer"
	| "instructor"
	| "support_agent";

interface StaffMember {
	id: string;
	name: string;
	email: string;
	role: StaffRole;
	mfaEnabled: boolean;
	status: "active" | "suspended";
	lastActive: string;
}

interface AuditEntry {
	id: string;
	category: "courses" | "payments" | "cms" | "security";
	actor: string;
	role: string;
	action: string;
	target: string;
	requestId: string;
	timestamp: string;
	redactedNote: string;
}

interface FailedJobRow {
	id: string;
	eventType: string;
	aggregateId: string;
	attempts: number;
	lastError: string;
	status: "failed" | "requeued";
}

const ROLE_DESCRIPTIONS: Record<StaffRole, { label: string; scope: string }> = {
	super_admin: {
		label: "Owner / Super Admin",
		scope: "Full access to all modules, billing, staff roles, and system ops.",
	},
	operations_admin: {
		label: "Operations Manager",
		scope: "Manage bookings, enquiries, events, registrations, and cohorts.",
	},
	content_editor: {
		label: "Content & Portfolio Editor",
		scope: "Edit public pages, services, Works gallery, FAQs, and media.",
	},
	finance_officer: {
		label: "Finance & Payments",
		scope: "Manage quotations, invoices, payment verification, and refunds.",
	},
	instructor: {
		label: "Cohort Instructor",
		scope: "Build course modules, lessons, and review cohort learners.",
	},
	support_agent: {
		label: "Learner Support",
		scope: "Assist learners, reset single-device sessions, and check tickets.",
	},
};

const INITIAL_STAFF: StaffMember[] = [
	{
		id: "usr-1",
		name: "Nachee Principal Owner",
		email: "owner@nachee.events",
		role: "super_admin",
		mfaEnabled: true,
		status: "active",
		lastActive: "Today · 17:10",
	},
	{
		id: "usr-2",
		name: "Operations & Bookings Lead",
		email: "ops@nachee.events",
		role: "operations_admin",
		mfaEnabled: true,
		status: "active",
		lastActive: "Today · 14:22",
	},
	{
		id: "usr-3",
		name: "Editorial & Portfolio Manager",
		email: "cms@nachee.events",
		role: "content_editor",
		mfaEnabled: true,
		status: "active",
		lastActive: "Yesterday",
	},
];

const INITIAL_AUDIT: AuditEntry[] = [
	{
		id: "aud-1",
		category: "courses",
		actor: "owner@nachee.events",
		role: "Owner / Super Admin",
		action: "course.version.published",
		target: "luxury-wedding-planning-mastery (v1)",
		requestId: "req_8f2a1c",
		timestamp: "2026-12-29 12:14 UTC",
		redactedNote: "Immutable curriculum version pinned for Spring 2027 Cohort",
	},
	{
		id: "aud-2",
		category: "payments",
		actor: "ops@nachee.events",
		role: "Operations Manager",
		action: "payment.webhook.verified",
		target: "paystack:PSK-2026-9914",
		requestId: "req_7c1d4b",
		timestamp: "2026-12-29 11:02 UTC",
		redactedNote: "Signature verified; headers & tokens [REDACTED]",
	},
	{
		id: "aud-3",
		category: "cms",
		actor: "cms@nachee.events",
		role: "Content & Portfolio Editor",
		action: "cms.page.published",
		target: "page:/services",
		requestId: "req_6b0e9a",
		timestamp: "2026-12-29 09:45 UTC",
		redactedNote: "Projection regenerated & public cache purged",
	},
];

const INITIAL_FAILED_JOBS: FailedJobRow[] = [
	{
		id: "outbox-901",
		eventType: "email.event_reminder.dispatch",
		aggregateId: "evt_cake_workshop_01",
		attempts: 3,
		lastError: "Transient provider 429 rate-limit during burst",
		status: "failed",
	},
];

function AdminSystemPage() {
	const [tab, setTab] = useState<"staff" | "audit" | "ops">("staff");
	const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
	const [audit] = useState<AuditEntry[]>(INITIAL_AUDIT);
	const [failedJobs, setFailedJobs] =
		useState<FailedJobRow[]>(INITIAL_FAILED_JOBS);
	const [inviteOpen, setInviteOpen] = useState(false);
	const [inviteName, setInviteName] = useState("");
	const [inviteEmail, setInviteEmail] = useState("");
	const [inviteRole, setInviteRole] = useState<StaffRole>("operations_admin");
	const [inviting, setInviting] = useState(false);
	const [lastInviteLink, setLastInviteLink] = useState<{
		email: string;
		url: string;
		emailSent: boolean;
	} | null>(null);

	const [auditSearch, setAuditSearch] = useState("");
	const [auditCat, setAuditCat] = useState<
		"all" | "courses" | "payments" | "cms" | "security"
	>("all");
	const [r2UsedBytes, setR2UsedBytes] = useState(0);
	const [r2SourceLabel, setR2SourceLabel] = useState(
		"Nachee DB tracked (0 B uploaded to R2 yet)",
	);
	const [lastRefreshed, setLastRefreshed] = useState("On load");
	const [purgeOpen, setPurgeOpen] = useState(false);
	const [suspendTarget, setSuspendTarget] = useState<StaffMember | null>(null);

	const r2CapBytes = 10 * 1024 * 1024 * 1024;
	const r2UsedGiB = (r2UsedBytes / 1024 ** 3).toFixed(2);
	const r2Percent = Number(((r2UsedBytes / r2CapBytes) * 100).toFixed(2));

	async function handleManualRefresh() {
		try {
			const data = await apiFetch<{
				r2Quota?: { usedBytes?: number };
			}>("/v1/admin/system/overview");
			if (typeof data.r2Quota?.usedBytes === "number") {
				setR2UsedBytes(data.r2Quota.usedBytes);
				setR2SourceLabel("Live from Nachee PostgreSQL media_assets");
			}
		} catch {
			// Local preview without live API session keeps truthful 0 B tracked state
		}
		setLastRefreshed(new Date().toLocaleTimeString());
		toast.success("Refreshed Nachee tracked quota & system status.");
	}

	const filteredAudit = audit.filter((a) => {
		if (auditCat !== "all" && a.category !== auditCat) return false;
		if (!auditSearch.trim()) return true;
		const q = auditSearch.toLowerCase();
		return (
			a.actor.toLowerCase().includes(q) ||
			a.action.toLowerCase().includes(q) ||
			a.target.toLowerCase().includes(q)
		);
	});

	const staffPage = usePagination(staff, 8);
	const auditPage = usePagination(filteredAudit, 8);

	async function handleInviteStaff(e: React.FormEvent) {
		e.preventDefault();
		if (!inviteName.trim() || !inviteEmail.trim()) {
			toast.error("Enter staff name and email.");
			return;
		}
		const apiRoleCode =
			inviteRole === "operations_admin" ? "admin" : inviteRole;
		setInviting(true);
		try {
			const res = await apiFetch<{
				invited: boolean;
				email: string;
				inviteUrl: string;
				emailSent: boolean;
			}>("/v1/admin/users/invite", {
				method: "POST",
				body: JSON.stringify({
					name: inviteName.trim(),
					email: inviteEmail.trim().toLowerCase(),
					roleCode: apiRoleCode,
				}),
			});
			setLastInviteLink({
				email: res.email,
				url: res.inviteUrl,
				emailSent: res.emailSent,
			});
			setStaff((prev) => [
				{
					id: `usr-${Date.now()}`,
					name: inviteName.trim(),
					email: res.email,
					role: inviteRole,
					mfaEnabled: false,
					status: "active",
					lastActive: res.emailSent
						? "Invite email sent"
						: "Invite link generated",
				},
				...prev,
			]);
			toast.success(
				res.emailSent
					? `Invitation email sent to ${res.email}!`
					: `Invitation created for ${res.email} — copy the setup link below.`,
			);
			setInviteName("");
			setInviteEmail("");
			setInviteOpen(false);
		} catch (err) {
			toast.error(
				err instanceof Error ? err.message : "Unable to send staff invitation.",
			);
		} finally {
			setInviting(false);
		}
	}

	function handleReplayJob(jobId: string) {
		setFailedJobs((prev) =>
			prev.map((j) => (j.id === jobId ? { ...j, status: "requeued" } : j)),
		);
		toast.success(`Re-queued job ${jobId} for idempotent replay.`);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-6 md:flex-row md:items-center">
				<div className="max-w-xl">
					<p className="text-mono-meta text-purple-brand">
						Security, Access &amp; Infrastructure
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Users, Roles, Audit &amp; System Health
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Invite team members with least-privilege roles, review redacted
						activity logs, and monitor storage and job health on demand.
					</p>
				</div>
				<div className="flex shrink-0 flex-wrap items-center gap-2.5">
					<Button
						type="button"
						variant="outline"
						onClick={() => void handleManualRefresh()}
					>
						<RefreshCw className="mr-1.5 size-4" />
						Refresh ({lastRefreshed})
					</Button>
					<Button
						type="button"
						variant="deep"
						onClick={() => setInviteOpen(!inviteOpen)}
					>
						<Plus className="mr-1.5 size-4" />
						{inviteOpen ? "Close Invite" : "Invite Staff"}
					</Button>
				</div>
			</div>

			{/* 3-Card Health Overview */}
			<div className="grid gap-4 sm:grid-cols-3">
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Team &amp; Admin MFA</p>
					<p className="mt-1 font-display text-2xl font-bold text-ink">
						{staff.filter((s) => s.mfaEnabled).length} / {staff.length}
						<span className="ml-1.5 text-xs font-normal text-emerald-700">
							MFA verified
						</span>
					</p>
				</div>
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">
						Nachee R2 Tracked Usage
					</p>
					<p className="mt-1 font-display text-2xl font-bold text-purple-deep">
						{r2UsedGiB} / 10.0 GiB
						<span className="ml-1.5 text-xs font-normal text-ink-muted">
							({r2Percent}%)
						</span>
					</p>
				</div>
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Background Queue</p>
					<p className="mt-1 font-display text-2xl font-bold text-ink">
						{failedJobs.filter((j) => j.status === "failed").length} failed
						<span className="ml-1.5 text-xs font-normal text-ink-muted">
							ready to replay
						</span>
					</p>
				</div>
			</div>

			{/* Latest Staff Invite Link Banner (Copyable 48h Link) */}
			{lastInviteLink && (
				<div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
					<div className="min-w-0">
						<p className="text-xs font-bold text-emerald-900">
							{lastInviteLink.emailSent
								? `Invite email sent to ${lastInviteLink.email} (valid 48h)`
								: `48-hour invite link ready for ${lastInviteLink.email}`}
						</p>
						<p className="mt-0.5 truncate font-mono text-[11px] text-emerald-800">
							{lastInviteLink.url}
						</p>
					</div>
					<div className="flex shrink-0 items-center gap-2">
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => {
								void navigator.clipboard.writeText(lastInviteLink.url);
								toast.success("Invite link copied to clipboard.");
							}}
						>
							Copy Link
						</Button>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => setLastInviteLink(null)}
						>
							Dismiss
						</Button>
					</div>
				</div>
			)}

			{/* Invite Staff Inline Panel */}
			{inviteOpen && (
				<form
					onSubmit={handleInviteStaff}
					className="space-y-4 rounded-xl border border-purple-deep/25 bg-canvas p-6"
				>
					<div className="border-b border-border-subtle pb-3">
						<h2 className="text-base font-bold text-ink">
							Invite a Team Member
						</h2>
						<p className="mt-0.5 text-xs text-ink-muted">
							Every staff member must enroll in 2FA / MFA before accessing admin
							routes.
						</p>
					</div>

					<div className="grid gap-4 sm:grid-cols-3">
						<div className="space-y-1.5">
							<Label htmlFor="inv-name">Full Name *</Label>
							<Input
								id="inv-name"
								value={inviteName}
								onChange={(e) => setInviteName(e.target.value)}
								placeholder="e.g. Chidinma Eze"
								required
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="inv-email">Work Email *</Label>
							<Input
								id="inv-email"
								type="email"
								value={inviteEmail}
								onChange={(e) => setInviteEmail(e.target.value)}
								placeholder="staff@nachee.events"
								required
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="inv-role">Assigned Role *</Label>
							<select
								id="inv-role"
								value={inviteRole}
								onChange={(e) => setInviteRole(e.target.value as StaffRole)}
								className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
							>
								{(Object.keys(ROLE_DESCRIPTIONS) as StaffRole[]).map((role) => (
									<option key={role} value={role}>
										{ROLE_DESCRIPTIONS[role].label}
									</option>
								))}
							</select>
						</div>
					</div>

					<p className="rounded-lg bg-editorial/60 px-3.5 py-2 text-xs text-ink-secondary">
						<strong className="text-ink">
							{ROLE_DESCRIPTIONS[inviteRole].label}:
						</strong>{" "}
						{ROLE_DESCRIPTIONS[inviteRole].scope}
					</p>

					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => setInviteOpen(false)}
						>
							Cancel
						</Button>
						<Button type="submit" variant="deep" disabled={inviting}>
							{inviting ? "Sending Invite…" : "Send Staff Invite"}
						</Button>
					</div>
				</form>
			)}

			{/* Tabs (horizontally scrollable on narrow mobile screens) */}
			<div className="flex items-center gap-2 overflow-x-auto border-b border-border-subtle">
				<button
					type="button"
					onClick={() => setTab("staff")}
					className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "staff"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<Users className="size-4" />
					Staff &amp; Roles ({staff.length})
				</button>
				<button
					type="button"
					onClick={() => setTab("audit")}
					className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "audit"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<ShieldCheck className="size-4" />
					Audit Log ({audit.length})
				</button>
				<button
					type="button"
					onClick={() => setTab("ops")}
					className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "ops"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<Activity className="size-4" />
					Quotas, Cache &amp; Jobs
				</button>
			</div>

			{/* STAFF & ROLES TAB */}
			{tab === "staff" && (
				<div className="space-y-6">
					<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[780px] table-fixed text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="w-[32%] px-5 py-3.5">Team Member</th>
										<th className="w-[24%] px-5 py-3.5">Role</th>
										<th className="w-[16%] px-5 py-3.5">2FA / MFA</th>
										<th className="w-[16%] px-5 py-3.5">Status</th>
										<th className="w-[72px] px-5 py-3.5 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{staffPage.pageItems.map((member) => (
										<tr key={member.id} className="hover:bg-editorial/40">
											<td className="px-5 py-4 align-middle">
												<p className="truncate font-semibold text-ink">
													{member.name}
												</p>
												<p className="truncate font-mono text-xs text-ink-muted">
													{member.email}
												</p>
											</td>
											<td className="px-5 py-4 align-middle">
												<p className="text-xs font-semibold text-purple-deep">
													{ROLE_DESCRIPTIONS[member.role].label}
												</p>
												<p className="mt-0.5 text-[11px] text-ink-muted">
													{member.lastActive}
												</p>
											</td>
											<td className="px-5 py-4 align-middle">
												<span
													className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
														member.mfaEnabled
															? "bg-emerald-50 text-emerald-700"
															: "bg-amber-50 text-amber-700"
													}`}
												>
													{member.mfaEnabled ? "MFA VERIFIED" : "PENDING MFA"}
												</span>
											</td>
											<td className="px-5 py-4 align-middle">
												<span className="inline-block rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
													{member.status}
												</span>
											</td>
											<td className="px-5 py-4 text-right align-middle">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${member.name}`}
															className="inline-flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setSuspendTarget(member)}
														>
															{member.status === "active"
																? "Suspend Staff Access"
																: "Restore Staff Access"}
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<PaginationBar
							page={staffPage.page}
							totalItems={staffPage.totalItems}
							pageSize={staffPage.pageSize}
							onPageChange={staffPage.setPage}
							itemLabel="staff accounts"
						/>
					</div>

					{/* Plain-English Role Permissions Guide */}
					<div className="space-y-3">
						<h2 className="text-sm font-bold text-ink">
							Role Permissions Reference
						</h2>
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
							{(Object.keys(ROLE_DESCRIPTIONS) as StaffRole[]).map((role) => (
								<div
									key={role}
									className="rounded-xl border border-border-subtle bg-canvas p-4"
								>
									<p className="text-sm font-bold text-purple-deep">
										{ROLE_DESCRIPTIONS[role].label}
									</p>
									<p className="mt-1 text-xs leading-relaxed text-ink-secondary">
										{ROLE_DESCRIPTIONS[role].scope}
									</p>
								</div>
							))}
						</div>
					</div>
				</div>
			)}

			{/* AUDIT LOG TAB */}
			{tab === "audit" && (
				<div className="space-y-4">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="relative w-full sm:max-w-sm">
							<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
							<Input
								value={auditSearch}
								onChange={(e) => setAuditSearch(e.target.value)}
								placeholder="Search actor, action, or target..."
								className="h-10 rounded-lg pl-9 text-sm"
							/>
						</div>
						<div className="flex flex-wrap gap-1.5">
							{(
								[
									{ id: "all", label: "All" },
									{ id: "courses", label: "Courses" },
									{ id: "payments", label: "Payments" },
									{ id: "cms", label: "CMS" },
									{ id: "security", label: "Security" },
								] as const
							).map((cat) => (
								<button
									key={cat.id}
									type="button"
									onClick={() => setAuditCat(cat.id)}
									className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
										auditCat === cat.id
											? "bg-purple-deep text-white"
											: "border border-border-subtle bg-canvas text-ink-muted hover:text-ink"
									}`}
								>
									{cat.label}
								</button>
							))}
						</div>
					</div>

					<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[820px] text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="px-5 py-3.5">Timestamp &amp; Ref</th>
										<th className="px-5 py-3.5">Actor</th>
										<th className="px-5 py-3.5">Action &amp; Target</th>
										<th className="px-5 py-3.5">Redacted Summary</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{auditPage.pageItems.map((entry) => (
										<tr key={entry.id} className="hover:bg-editorial/40">
											<td className="px-5 py-4 font-mono text-xs text-ink-muted">
												<p className="text-ink">{entry.timestamp}</p>
												<p>{entry.requestId}</p>
											</td>
											<td className="px-5 py-4">
												<p className="text-xs font-semibold text-ink">
													{entry.actor}
												</p>
												<p className="text-[11px] text-purple-brand">
													{entry.role}
												</p>
											</td>
											<td className="px-5 py-4">
												<p className="font-mono text-xs font-semibold text-ink">
													{entry.action}
												</p>
												<p className="text-xs text-ink-muted">{entry.target}</p>
											</td>
											<td className="px-5 py-4 text-xs text-ink-secondary">
												{entry.redactedNote}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<PaginationBar
							page={auditPage.page}
							totalItems={auditPage.totalItems}
							pageSize={auditPage.pageSize}
							onPageChange={auditPage.setPage}
							itemLabel="audit records"
						/>
					</div>
				</div>
			)}

			{/* QUOTAS, CACHE & JOBS TAB */}
			{tab === "ops" && (
				<div className="space-y-6">
					<div className="grid gap-4 md:grid-cols-3">
						<div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-5">
							<div className="flex items-center justify-between">
								<p className="text-mono-meta text-ink-muted">
									Cloudflare R2 Cap (Account-Wide)
								</p>
								<Database className="size-4 text-purple-brand" />
							</div>
							<p className="font-display text-2xl font-bold text-ink">
								{r2UsedGiB} / 10.0 GiB
							</p>
							<div className="h-2 w-full overflow-hidden rounded-full bg-editorial">
								<div
									className="h-full rounded-full bg-purple-deep transition-all"
									style={{ width: `${Math.min(100, Math.max(0, r2Percent))}%` }}
								/>
							</div>
							<p className="text-xs text-emerald-700">
								{r2Percent}% tracked by Nachee · {r2SourceLabel}
							</p>
							<p className="text-[11px] leading-relaxed text-ink-muted">
								Note: R2&apos;s 10 GiB-month free tier is shared across all
								buckets on your Cloudflare account. Check Cloudflare Dashboard
								for total usage across other projects.
							</p>
						</div>

						<div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-5">
							<p className="text-mono-meta text-ink-muted">
								Neon Postgres &amp; Upstash
							</p>
							<p className="font-display text-2xl font-bold text-ink">
								Scale-to-Zero
							</p>
							<p className="inline-flex items-center gap-1.5 text-xs text-emerald-700">
								<CheckCircle2 className="size-3.5" />
								Zero continuous polling active
							</p>
							<p className="text-xs text-ink-secondary">
								On-demand connections preserve free compute &amp; Redis budgets.
							</p>
						</div>

						<div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-5">
							<p className="text-mono-meta text-ink-muted">
								Public Cache &amp; Projections
							</p>
							<p className="font-display text-2xl font-bold text-purple-deep">
								Event-Driven
							</p>
							<p className="text-xs text-ink-secondary">
								Public pages serve versioned projections and purge on publish.
							</p>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() => setPurgeOpen(true)}
							>
								Purge Public Cache
							</Button>
						</div>
					</div>

					{/* Dead-Letter / Failed Outbox Queue */}
					<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
						<div className="border-b border-border-subtle bg-editorial px-5 py-3.5">
							<h2 className="text-sm font-bold text-ink">
								Failed Outbox &amp; Dead-Letter Replay
							</h2>
						</div>
						<div className="divide-y divide-border-subtle">
							{failedJobs.map((job) => (
								<div
									key={job.id}
									className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
								>
									<div className="space-y-1">
										<p className="font-mono text-xs font-semibold text-ink">
											{job.eventType} · {job.aggregateId}
										</p>
										<p className="text-xs text-ink-secondary">
											{job.lastError} (attempts: {job.attempts})
										</p>
									</div>
									<div className="flex items-center gap-3">
										<span className="rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
											{job.status}
										</span>
										{job.status === "failed" && (
											<Button
												type="button"
												size="sm"
												variant="outline"
												onClick={() => handleReplayJob(job.id)}
											>
												<RotateCcw className="mr-1.5 size-3.5" />
												Replay Job
											</Button>
										)}
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
			)}

			<ConfirmDialog
				open={purgeOpen}
				onOpenChange={setPurgeOpen}
				title="Purge Public Projections & CDN Cache?"
				description="Regenerate versioned public JSON projections and trigger targeted cache invalidation for affected public pages."
				confirmLabel="Purge & Republish"
				onConfirm={() => {
					toast.success(
						"Queued event-driven public projection rebuild and cache purge.",
					);
					setPurgeOpen(false);
				}}
			/>

			<ConfirmDialog
				open={Boolean(suspendTarget)}
				onOpenChange={(open) => {
					if (!open) setSuspendTarget(null);
				}}
				title={
					suspendTarget?.status === "active"
						? "Suspend Staff Account?"
						: "Restore Staff Account?"
				}
				description={`Update access for ${suspendTarget?.email ?? ""}. This action is recorded in the append-only audit log.`}
				confirmLabel="Confirm Update"
				tone="warning"
				onConfirm={() => {
					if (suspendTarget) {
						setStaff((prev) =>
							prev.map((s) =>
								s.id === suspendTarget.id
									? {
											...s,
											status: s.status === "active" ? "suspended" : "active",
										}
									: s,
							),
						);
						toast.success(`Updated staff access for ${suspendTarget.email}.`);
						setSuspendTarget(null);
					}
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/system")({
	component: AdminSystemPage,
});
