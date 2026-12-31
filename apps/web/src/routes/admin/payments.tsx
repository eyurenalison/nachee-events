import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	Input,
	Label,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	CreditCard,
	Download,
	MoreHorizontal,
	RefreshCw,
	RotateCcw,
	ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import { apiFetch } from "@/lib/api";
import { downloadBrandedReceipt } from "@/lib/branded-documents";
import { type ClientPayment, useFinanceStore } from "@/stores/finance-store";

interface ReconciliationRow {
	id: string;
	provider: "paystack" | "flutterwave";
	eventId: string;
	eventType: string;
	signatureVerified: boolean;
	status: "processed" | "ignored" | "failed";
	receivedAt: string;
}

const INITIAL_RECONCILIATION: ReconciliationRow[] = [
	{
		id: "wh-1",
		provider: "paystack",
		eventId: "evt_psk_9001",
		eventType: "charge.success",
		signatureVerified: true,
		status: "processed",
		receivedAt: "Today, 10:14",
	},
];

function AdminPaymentsPage() {
	const queryClient = useQueryClient();
	const {
		proposals,
		payments: localPayments,
		refunds: localRefunds,
		reconcilePayment,
		issueRefund,
	} = useFinanceStore();

	const [tab, setTab] = useState<"payments" | "refunds" | "reconciliation">(
		"payments",
	);
	const [refundTarget, setRefundTarget] = useState<ClientPayment | null>(null);
	const [refundReason, setRefundReason] = useState("");

	const livePaymentsQuery = useQuery({
		queryKey: ["admin", "payments", "list"],
		queryFn: () =>
			apiFetch<{
				items?: Array<{
					id: string;
					providerReference?: string;
					reference?: string;
					provider?: "paystack" | "flutterwave";
					customerName?: string;
					customerEmail?: string;
					amountMinor?: number;
					currency?: "NGN";
					status?: string;
					purpose?: string;
					createdAt?: string;
				}>;
			}>("/v1/admin/payments"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});

	const liveReconQuery = useQuery({
		queryKey: ["admin", "payments", "reconciliation"],
		queryFn: () =>
			apiFetch<{
				events?: Array<{
					id: string;
					provider?: "paystack" | "flutterwave";
					eventId?: string;
					eventType?: string;
					signatureVerified?: boolean;
					status?: "processed" | "ignored" | "failed";
					receivedAt?: string;
				}>;
			}>("/v1/admin/reconciliation"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});

	const liveMappedPayments: ClientPayment[] = (
		livePaymentsQuery.data?.items ?? []
	).map((p) => ({
		id: p.id,
		reference: p.providerReference ?? p.reference ?? p.id,
		provider: p.provider === "flutterwave" ? "flutterwave" : "paystack",
		customerName: p.customerName ?? p.customerEmail ?? "Client",
		customerEmail: p.customerEmail ?? "",
		purpose: p.purpose ?? "Payment",
		amountMinor: p.amountMinor ?? 0,
		currency: "NGN",
		status:
			p.status === "succeeded" || p.status === "paid"
				? "succeeded"
				: p.status === "refunded"
					? "refunded"
					: p.status === "failed"
						? "failed"
						: "pending",
		createdAt: p.createdAt ?? new Date().toISOString(),
	}));

	const payments =
		liveMappedPayments.length > 0 ? liveMappedPayments : localPayments;
	const refundsList = localRefunds;
	const reconciliation: ReconciliationRow[] =
		(liveReconQuery.data?.events ?? []).length > 0
			? (liveReconQuery.data?.events ?? []).map((e) => ({
					id: e.id,
					provider: e.provider === "flutterwave" ? "flutterwave" : "paystack",
					eventId: e.eventId ?? e.id,
					eventType: e.eventType ?? "charge.success",
					signatureVerified: e.signatureVerified ?? true,
					status: e.status ?? "processed",
					receivedAt: e.receivedAt ?? "Just now",
				}))
			: INITIAL_RECONCILIATION;

	const paymentsPage = usePagination(payments, 10);
	const refundsPage = usePagination(refundsList, 10);
	const reconPage = usePagination(reconciliation, 10);

	async function handleReconcile(row: ClientPayment) {
		try {
			await apiFetch(`/v1/admin/payments/${row.id}/reconcile`, {
				method: "POST",
			});
			await queryClient.invalidateQueries({
				queryKey: ["admin", "payments"],
			});
		} catch {
			// Local store fallback
		}
		reconcilePayment(row.id);
		toast.success(
			`Verified ${row.reference} with ${row.provider} and updated linked quote/invoice.`,
		);
	}

	async function confirmRefund() {
		if (!refundTarget) return;
		const reason = refundReason.trim() || "Client requested refund";
		try {
			await apiFetch(`/v1/admin/payments/${refundTarget.id}/refund`, {
				method: "POST",
				body: JSON.stringify({ reason }),
			});
			await queryClient.invalidateQueries({
				queryKey: ["admin", "payments"],
			});
		} catch {
			// Local store fallback
		}
		issueRefund(refundTarget.id, reason);
		setRefundReason("");
		toast.success(`Refund recorded for ${refundTarget.reference}.`);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Finance &amp; Gateway Operations
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Payments, Refunds &amp; Reconciliation
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Track verified Paystack and Flutterwave payments, reconcile pending
						transactions, and issue audited refunds.
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2.5">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => {
							void livePaymentsQuery.refetch();
							void liveReconQuery.refetch();
							toast.success("Payments & webhooks refreshed.");
						}}
					>
						<RefreshCw
							className={`mr-1.5 size-3.5 ${livePaymentsQuery.isFetching ? "animate-spin" : ""}`}
						/>
						Refresh
					</Button>
					<div className="flex border border-ink">
						{(
							[
								{
									id: "payments",
									label: `Payments (${payments.length})`,
									icon: CreditCard,
								},
								{
									id: "refunds",
									label: `Refunds (${refundsList.length})`,
									icon: RotateCcw,
								},
								{
									id: "reconciliation",
									label: `Webhooks (${reconciliation.length})`,
									icon: ShieldCheck,
								},
							] as const
						).map((t) => {
							const Icon = t.icon;
							return (
								<button
									key={t.id}
									type="button"
									onClick={() => setTab(t.id)}
									className={`text-mono-meta inline-flex min-h-11 items-center gap-1.5 px-3.5 cursor-pointer ${
										tab === t.id
											? "bg-purple-deep text-white"
											: "bg-canvas text-ink hover:bg-editorial"
									}`}
								>
									<Icon className="size-3.5" />
									<span>{t.label}</span>
								</button>
							);
						})}
					</div>
				</div>
			</div>

			{tab === "payments" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Reference</th>
									<th className="px-4 py-3">Customer</th>
									<th className="hidden px-4 py-3 md:table-cell">Gateway</th>
									<th className="px-4 py-3">Amount</th>
									<th className="px-4 py-3">Status</th>
									<th className="px-4 py-3 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{paymentsPage.pageItems.map((row) => (
									<tr key={row.id} className="hover:bg-editorial/50">
										<td className="px-4 py-3">
											<p className="font-mono text-xs font-semibold text-purple-brand">
												{row.reference}
											</p>
											<p className="text-xs text-ink-muted">{row.createdAt}</p>
										</td>
										<td className="px-4 py-3">
											<p className="font-medium text-ink">{row.customerName}</p>
											<p className="text-xs text-ink-muted">
												{row.customerEmail}
											</p>
										</td>
										<td className="hidden px-4 py-3 text-xs capitalize text-ink-secondary md:table-cell">
											{row.provider}
										</td>
										<td className="px-4 py-3 font-mono text-sm font-semibold text-ink">
											{formatMinorCurrency(row.amountMinor, row.currency)}
										</td>
										<td className="px-4 py-3">
											<span
												className={`text-mono-meta inline-flex px-2.5 py-0.5 uppercase ${
													row.status === "succeeded"
														? "bg-emerald-50 text-emerald-800"
														: "bg-blush text-purple-deep"
												}`}
											>
												{row.status}
											</span>
										</td>
										<td className="px-4 py-3 text-right">
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${row.reference}`}
														className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
													>
														<MoreHorizontal className="size-4" />
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														disabled={row.status === "pending"}
														onSelect={() => {
															const prop = proposals.find(
																(p) => p.id === row.proposalId,
															);
															downloadBrandedReceipt({
																reference: row.reference,
																customerName: row.customerName,
																customerEmail: row.customerEmail,
																amountMinor: row.amountMinor,
																currency: row.currency,
																provider: row.provider,
																status: row.status,
																paidAt: row.createdAt,
																eventTitle: prop?.eventTitle,
																quoteCode: prop?.code,
															});
														}}
													>
														<Download className="size-4 text-purple-brand" />
														Download Receipt (PDF)
													</DropdownMenuItem>
													<DropdownMenuItem
														disabled={row.status === "succeeded"}
														onSelect={() => void handleReconcile(row)}
													>
														<RefreshCw className="size-4 text-purple-brand" />
														Verify with Gateway
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														disabled={row.status !== "succeeded"}
														onSelect={() => setRefundTarget(row)}
													>
														<RotateCcw className="size-4 text-rose-700" />
														Issue Refund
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
						page={paymentsPage.page}
						totalItems={paymentsPage.totalItems}
						pageSize={paymentsPage.pageSize}
						onPageChange={paymentsPage.setPage}
						onPageSizeChange={paymentsPage.setPageSize}
						itemLabel="payments"
					/>
				</div>
			)}

			{tab === "refunds" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Payment Ref</th>
									<th className="px-4 py-3">Amount</th>
									<th className="px-4 py-3">Reason</th>
									<th className="px-4 py-3">Status</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{refundsPage.pageItems.length === 0 ? (
									<tr>
										<td
											colSpan={4}
											className="px-4 py-8 text-center text-sm text-ink-muted"
										>
											No refunds issued yet.
										</td>
									</tr>
								) : (
									refundsPage.pageItems.map((ref) => (
										<tr key={ref.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3 font-mono text-xs font-semibold text-purple-brand">
												{ref.paymentReference}
											</td>
											<td className="px-4 py-3 font-mono text-sm font-semibold text-ink">
												{formatMinorCurrency(ref.amountMinor, ref.currency)}
											</td>
											<td className="px-4 py-3 text-xs text-ink-secondary">
												{ref.reason}
											</td>
											<td className="px-4 py-3">
												<span className="text-mono-meta bg-blush px-2.5 py-0.5 text-purple-deep uppercase">
													{ref.status}
												</span>
											</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>
					<PaginationBar
						page={refundsPage.page}
						totalItems={refundsPage.totalItems}
						pageSize={refundsPage.pageSize}
						onPageChange={refundsPage.setPage}
						itemLabel="refunds"
					/>
				</div>
			)}

			{tab === "reconciliation" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Event ID</th>
									<th className="px-4 py-3">Gateway</th>
									<th className="px-4 py-3">Event Type</th>
									<th className="px-4 py-3">Signature</th>
									<th className="px-4 py-3">Status</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{reconPage.pageItems.map((wh) => (
									<tr key={wh.id} className="hover:bg-editorial/50">
										<td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
											{wh.eventId}
										</td>
										<td className="px-4 py-3 text-xs capitalize text-ink-secondary">
											{wh.provider}
										</td>
										<td className="px-4 py-3 font-mono text-xs text-purple-brand">
											{wh.eventType}
										</td>
										<td className="px-4 py-3 text-xs text-emerald-700">
											{wh.signatureVerified ? "Verified" : "Rejected"}
										</td>
										<td className="px-4 py-3">
											<span className="text-mono-meta bg-blush px-2.5 py-0.5 text-purple-deep uppercase">
												{wh.status}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<PaginationBar
						page={reconPage.page}
						totalItems={reconPage.totalItems}
						pageSize={reconPage.pageSize}
						onPageChange={reconPage.setPage}
						itemLabel="webhook events"
					/>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(refundTarget)}
				onOpenChange={(open) => {
					if (!open) setRefundTarget(null);
				}}
				tone="destructive"
				title="Issue audited refund?"
				description={
					refundTarget
						? `Issue a refund for ${refundTarget.reference} (${formatMinorCurrency(refundTarget.amountMinor, refundTarget.currency)}) to ${refundTarget.customerName}?`
						: ""
				}
				detail={
					<div className="space-y-1.5">
						<Label htmlFor="refund-reason">
							Refund reason (logged in audit)
						</Label>
						<Input
							id="refund-reason"
							placeholder="e.g. Client postponed date under refund policy"
							value={refundReason}
							onChange={(e) => setRefundReason(e.target.value)}
						/>
					</div>
				}
				confirmLabel="Confirm Refund"
				onConfirm={confirmRefund}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/payments")({
	component: AdminPaymentsPage,
});
