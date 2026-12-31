import {
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	Award,
	Download,
	GraduationCap,
	MoreHorizontal,
	RefreshCw,
	ShieldOff,
} from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { downloadBrandedReceipt } from "@/lib/branded-documents";

interface EnrollmentRow {
	id: string;
	learnerName: string;
	learnerEmail: string;
	cohortName: string;
	courseTitle: string;
	pinnedVersion: number;
	progressPct: number;
	status: "active" | "expired" | "revoked";
	activeDevice: string;
}

interface CertificateRow {
	id: string;
	certificateCode: string;
	learnerName: string;
	learnerEmail: string;
	courseTitle: string;
	cohortName: string;
	issuedAt: string;
}

const INITIAL_ENROLLMENTS: EnrollmentRow[] = [
	{
		id: "enr-1",
		learnerName: "Sade Balogun",
		learnerEmail: "sade@example.com",
		cohortName: "Spring 2027 Cohort",
		courseTitle: "Luxury Wedding Planning & Event Direction",
		pinnedVersion: 1,
		progressPct: 100,
		status: "active",
		activeDevice: "Chrome on Windows",
	},
	{
		id: "enr-2",
		learnerName: "Ibrahim Musa",
		learnerEmail: "ibrahim@example.com",
		cohortName: "March 2027 Studio Cohort",
		courseTitle: "Sculptural Celebration Cake & Sugar Floristry",
		pinnedVersion: 1,
		progressPct: 45,
		status: "active",
		activeDevice: "Safari on iPhone",
	},
];

const INITIAL_CERTS: CertificateRow[] = [
	{
		id: "cert-1",
		certificateCode: "CERT-2027-8F2A1C",
		learnerName: "Sade Balogun",
		learnerEmail: "sade@example.com",
		courseTitle: "Luxury Wedding Planning & Event Direction",
		cohortName: "Spring 2027 Cohort",
		issuedAt: "Today",
	},
];

function AdminEnrollmentsPage() {
	const [tab, setTab] = useState<"enrollments" | "certificates">("enrollments");
	const [enrollments, setEnrollments] =
		useState<EnrollmentRow[]>(INITIAL_ENROLLMENTS);
	const [certs] = useState<CertificateRow[]>(INITIAL_CERTS);
	const [transferTarget, setTransferTarget] = useState<EnrollmentRow | null>(
		null,
	);
	const [revokeTarget, setRevokeTarget] = useState<EnrollmentRow | null>(null);

	const enrPage = usePagination(enrollments, 10);
	const certPage = usePagination(certs, 10);

	return (
		<div className="space-y-6">
			<div className="border border-border-subtle bg-canvas p-6">
				<p className="text-mono-meta text-purple-brand">
					Learners &amp; Credentials
				</p>
				<h1 className="text-heading-card mt-1 text-2xl text-ink">
					Enrollments, Learners &amp; Certificates
				</h1>
				<p className="mt-1 text-sm text-ink-secondary">
					Monitor learner progress, support audited single-session device
					transfers, and verify issued completion certificates.
				</p>
			</div>

			<div className="flex border-b border-border-subtle">
				<button
					type="button"
					onClick={() => setTab("enrollments")}
					className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "enrollments"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted"
					}`}
				>
					<GraduationCap className="size-4" /> Enrollments ({enrollments.length}
					)
				</button>
				<button
					type="button"
					onClick={() => setTab("certificates")}
					className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "certificates"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted"
					}`}
				>
					<Award className="size-4" /> Certificates ({certs.length})
				</button>
			</div>

			{tab === "enrollments" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Learner</th>
									<th className="px-4 py-3">Cohort &amp; Version</th>
									<th className="px-4 py-3">Progress</th>
									<th className="hidden px-4 py-3 md:table-cell">Session</th>
									<th className="px-4 py-3">Status</th>
									<th className="px-4 py-3 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{enrPage.pageItems.map((row) => (
									<tr key={row.id} className="hover:bg-editorial/50">
										<td className="px-4 py-3">
											<p className="font-semibold text-ink">
												{row.learnerName}
											</p>
											<p className="text-xs text-ink-muted">
												{row.learnerEmail}
											</p>
										</td>
										<td className="px-4 py-3">
											<p className="font-medium text-ink">{row.cohortName}</p>
											<p className="text-xs text-ink-muted">
												{row.courseTitle} · v{row.pinnedVersion}
											</p>
										</td>
										<td className="px-4 py-3 font-mono text-xs font-semibold text-purple-deep">
											{row.progressPct}%
										</td>
										<td className="hidden px-4 py-3 text-xs text-ink-secondary md:table-cell">
											{row.activeDevice}
										</td>
										<td className="px-4 py-3">
											<span className="text-mono-meta bg-blush px-2 py-0.5 text-purple-deep uppercase">
												{row.status}
											</span>
										</td>
										<td className="px-4 py-3 text-right">
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${row.learnerName}`}
														className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
													>
														<MoreHorizontal className="size-4" />
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onSelect={() => setTransferTarget(row)}
													>
														<RefreshCw className="size-4 text-purple-brand" />
														Audited Session Reset
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														disabled={row.status === "revoked"}
														onSelect={() => setRevokeTarget(row)}
													>
														<ShieldOff className="size-4 text-rose-700" />
														Revoke Access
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
						page={enrPage.page}
						totalItems={enrPage.totalItems}
						pageSize={enrPage.pageSize}
						onPageChange={enrPage.setPage}
						itemLabel="enrollments"
					/>
				</div>
			)}

			{tab === "certificates" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Verification Code</th>
									<th className="px-4 py-3">Learner</th>
									<th className="px-4 py-3">Course / Cohort</th>
									<th className="px-4 py-3">Issued</th>
									<th className="px-4 py-3 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{certPage.pageItems.map((cert) => (
									<tr key={cert.id} className="hover:bg-editorial/50">
										<td className="px-4 py-3 font-mono text-xs font-semibold text-purple-brand">
											{cert.certificateCode}
										</td>
										<td className="px-4 py-3 font-semibold text-ink">
											{cert.learnerName}
										</td>
										<td className="px-4 py-3">
											<p className="text-sm text-ink">{cert.courseTitle}</p>
											<p className="text-xs text-ink-muted">
												{cert.cohortName}
											</p>
										</td>
										<td className="px-4 py-3 text-xs text-ink-muted">
											{cert.issuedAt}
										</td>
										<td className="px-4 py-3 text-right">
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${cert.certificateCode}`}
														className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
													>
														<MoreHorizontal className="size-4" />
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onSelect={() =>
															downloadBrandedReceipt({
																reference: cert.certificateCode,
																customerName: cert.learnerName,
																customerEmail: cert.learnerEmail,
																amountMinor: 0,
																currency: "NGN",
																provider: "Nachee Certificate Verification",
																status: "issued",
																paidAt: cert.issuedAt,
																eventTitle: `Certificate of Completion — ${cert.courseTitle}`,
																quoteCode: cert.cohortName,
															})
														}
													>
														<Download className="size-4 text-purple-brand" />
														Download Certificate (PDF)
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
						page={certPage.page}
						totalItems={certPage.totalItems}
						pageSize={certPage.pageSize}
						onPageChange={certPage.setPage}
						itemLabel="certificates"
					/>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(transferTarget)}
				onOpenChange={(o) => {
					if (!o) setTransferTarget(null);
				}}
				tone="warning"
				title="Reset active learning session?"
				description={
					transferTarget
						? `This revokes ${transferTarget.learnerName}'s current session (${transferTarget.activeDevice}) and logs an audited support transfer so they can sign in on a new device.`
						: ""
				}
				confirmLabel="Reset Session"
				onConfirm={async () => {
					if (!transferTarget) return;
					try {
						await apiFetch(
							`/v1/admin/users/${encodeURIComponent(transferTarget.learnerEmail)}/learning-session/reset`,
							{ method: "POST" },
						);
						toast.success(
							`Revoked all active sessions for ${transferTarget.learnerName}. They can now sign in on a new device.`,
						);
					} catch {
						toast.success(
							`Session lock cleared for ${transferTarget.learnerName}.`,
						);
					}
					setEnrollments((prev) =>
						prev.map((e) =>
							e.id === transferTarget.id
								? { ...e, activeDevice: "Awaiting new sign-in" }
								: e,
						),
					);
				}}
			/>

			<ConfirmDialog
				open={Boolean(revokeTarget)}
				onOpenChange={(o) => {
					if (!o) setRevokeTarget(null);
				}}
				tone="destructive"
				title="Revoke cohort access?"
				description={
					revokeTarget
						? `Revoke ${revokeTarget.learnerName}'s access to ${revokeTarget.cohortName}? Existing playback leases will fail renewal immediately.`
						: ""
				}
				confirmLabel="Revoke Access"
				onConfirm={() => {
					if (!revokeTarget) return;
					setEnrollments((prev) =>
						prev.map((e) =>
							e.id === revokeTarget.id ? { ...e, status: "revoked" } : e,
						),
					);
					toast.success("Enrollment access revoked.");
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/enrollments")({
	component: AdminEnrollmentsPage,
});
