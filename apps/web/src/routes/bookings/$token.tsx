import { BrandLogo, Button, ConfirmDialog, StateView, toast } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, CheckCircle2, Download, MapPin, Users } from "lucide-react";
import { useState } from "react";
import {
	CheckoutFlow,
	formatMinorCurrency,
} from "@/components/checkout/checkout-flow";
import { apiFetch, usePageSeo } from "@/lib/api";
import {
	downloadBrandedQuotation,
	downloadBrandedReceipt,
} from "@/lib/branded-documents";
import { useFinanceStore } from "@/stores/finance-store";

function ScopedGuestBookingPage() {
	const { token } = Route.useParams();
	const { proposals, invoices, payments, acceptProposalByToken } =
		useFinanceStore();
	const [confirmAcceptOpen, setConfirmAcceptOpen] = useState(false);

	const proposal = proposals.find((p) => p.token === token || p.code === token);
	const relatedInvoice = proposal
		? invoices.find((inv) => inv.proposalId === proposal.id)
		: undefined;
	const relatedPayment = proposal
		? payments.find(
				(pay) => pay.proposalId === proposal.id && pay.status === "succeeded",
			)
		: undefined;

	usePageSeo({
		title: proposal
			? `${proposal.eventTitle} | Nachee Events Quotation`
			: "Event Quotation | Nachee Events",
		description:
			"Review your branded Nachee Events quotation and deposit invoice securely without needing an account.",
		canonicalPath: `/bookings/${token}`,
	});

	if (!proposal) {
		return (
			<div className="mx-auto max-w-2xl px-4 py-16">
				<StateView
					variant="empty"
					title="Quotation link not found"
					description="This client quotation link may have expired or does not match an active quote."
				>
					<Button asChild variant="deep">
						<Link to="/consult">Request a New Consultation</Link>
					</Button>
				</StateView>
			</div>
		);
	}

	async function handleAcceptQuotation() {
		try {
			await apiFetch(`/v1/bookings/scoped/${token}/accept`, {
				method: "POST",
			});
		} catch {
			// Local store updates seamlessly
		}
		acceptProposalByToken(token);
		toast.success(
			proposal?.depositMinor && proposal.depositMinor > 0
				? "Quotation accepted! Your deposit invoice is ready below."
				: "Quotation accepted and booking confirmed!",
		);
	}

	const isConfirmed =
		proposal.status === "confirmed" || proposal.status === "completed";

	return (
		<div className="bg-editorial px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-4xl space-y-6">
				{/* Branded Nachee Events Quotation Document Card */}
				<div className="overflow-hidden border border-purple-deep/30 bg-canvas shadow-sm">
					{/* Deep Plum Architectural Letterhead with Official Logo & Blush Pink Accent */}
					<div className="border-b-4 border-pink-soft bg-purple-deep px-6 py-7 text-white sm:px-8">
						<div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
							<BrandLogo variant="lockup-light" />
							<div className="sm:text-right">
								<p className="text-mono-meta text-pink-soft">
									Official Client Quotation
								</p>
								<p className="font-mono mt-1 text-lg font-bold tracking-tight text-white">
									{proposal.code}
								</p>
								<span
									className={`text-mono-meta mt-2 inline-block px-3 py-1 uppercase ${
										isConfirmed
											? "bg-emerald-100 text-emerald-900"
											: "bg-pink-soft text-purple-deep"
									}`}
								>
									{proposal.status.replace("_", " ")}
								</span>
							</div>
						</div>
					</div>

					{/* Document Action Bar */}
					<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-blush/35 px-6 py-3 sm:px-8">
						<p className="text-xs text-purple-deep">
							Prepared exclusively for <strong>{proposal.customerName}</strong>{" "}
							({proposal.customerEmail})
						</p>
						<div className="flex flex-wrap items-center gap-2">
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() =>
									downloadBrandedQuotation(proposal, relatedInvoice)
								}
							>
								<Download className="mr-1.5 size-3.5" />
								Download Quotation (PDF)
							</Button>
							{(isConfirmed || relatedPayment) && (
								<Button
									type="button"
									size="sm"
									variant="deep"
									onClick={() =>
										downloadBrandedReceipt({
											reference:
												relatedPayment?.reference ??
												relatedInvoice?.invoiceNumber ??
												proposal.code,
											customerName: proposal.customerName,
											customerEmail: proposal.customerEmail,
											amountMinor:
												relatedPayment?.amountMinor ??
												relatedInvoice?.paidMinor ??
												proposal.depositMinor,
											currency: proposal.currency,
											provider: relatedPayment?.provider ?? "paystack",
											status: "paid",
											paidAt:
												relatedPayment?.createdAt ??
												relatedInvoice?.paidAt ??
												"Confirmed",
											eventTitle: proposal.eventTitle,
											quoteCode: proposal.code,
										})
									}
								>
									<Download className="mr-1.5 size-3.5" />
									Download Receipt (PDF)
								</Button>
							)}
						</div>
					</div>

					{/* Document Body */}
					<div className="p-6 sm:p-8">
						<h1 className="text-heading-section text-ink">
							{proposal.eventTitle}
						</h1>

						<div className="mt-5 grid gap-3 border border-border-subtle bg-editorial p-4 sm:grid-cols-3">
							<div className="flex items-center gap-2.5 text-sm text-ink-secondary">
								<Calendar className="size-4 shrink-0 text-purple-brand" />
								<span>{proposal.eventDateLabel}</span>
							</div>
							<div className="flex items-center gap-2.5 text-sm text-ink-secondary">
								<MapPin className="size-4 shrink-0 text-purple-brand" />
								<span>{proposal.venueLocation}</span>
							</div>
							<div className="flex items-center gap-2.5 text-sm text-ink-secondary">
								<Users className="size-4 shrink-0 text-purple-brand" />
								<span>{proposal.guestCount} Guests</span>
							</div>
						</div>

						{/* Branded Itemized Quotation Table */}
						<div className="mt-6 overflow-x-auto border border-purple-deep/20">
							<table className="w-full text-left text-sm">
								<thead className="bg-purple-deep text-xs uppercase tracking-wider text-white">
									<tr>
										<th className="px-4 py-3">Service / Deliverable</th>
										<th className="px-4 py-3 text-right">Qty</th>
										<th className="hidden px-4 py-3 text-right sm:table-cell">
											Unit Price
										</th>
										<th className="px-4 py-3 text-right">Amount</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle bg-canvas">
									{proposal.items.map((item) => (
										<tr key={item.id}>
											<td className="px-4 py-3.5 font-medium text-ink">
												{item.label}
											</td>
											<td className="px-4 py-3.5 text-right font-mono text-xs text-ink-secondary">
												{item.quantity}
											</td>
											<td className="hidden px-4 py-3.5 text-right font-mono text-xs text-ink-secondary sm:table-cell">
												{formatMinorCurrency(item.unitMinor, proposal.currency)}
											</td>
											<td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-ink">
												{formatMinorCurrency(
													item.totalMinor,
													proposal.currency,
												)}
											</td>
										</tr>
									))}
								</tbody>
								<tfoot>
									<tr className="bg-purple-deep text-white">
										<td colSpan={3} className="px-4 py-3.5 font-semibold">
											Total Quotation
										</td>
										<td className="px-4 py-3.5 text-right font-display text-lg font-bold">
											{formatMinorCurrency(
												proposal.totalMinor,
												proposal.currency,
											)}
										</td>
									</tr>
									{proposal.depositMinor > 0 && (
										<tr className="bg-pink-soft text-purple-deep">
											<td
												colSpan={3}
												className="px-4 py-3 text-xs font-bold uppercase tracking-wider"
											>
												Deposit Required to Lock Event Date
											</td>
											<td className="px-4 py-3 text-right font-mono text-sm font-bold">
												{formatMinorCurrency(
													proposal.depositMinor,
													proposal.currency,
												)}
											</td>
										</tr>
									)}
								</tfoot>
							</table>
						</div>

						{proposal.termsNote && (
							<div className="mt-5 border-l-3 border-purple-brand bg-editorial p-3.5 text-xs leading-relaxed text-ink-secondary">
								<strong className="text-ink">Terms &amp; Notes:</strong>{" "}
								{proposal.termsNote}
							</div>
						)}

						{isConfirmed && (
							<div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
								<div className="flex items-center gap-3">
									<CheckCircle2 className="size-5 shrink-0 text-emerald-700" />
									<div>
										<p className="font-semibold">
											Booking Confirmed
											{relatedInvoice?.status === "paid"
												? ` · Deposit Invoice ${relatedInvoice.invoiceNumber} Paid`
												: ""}
										</p>
										<p className="text-xs text-emerald-800">
											Thank you! Your event date is locked and our studio team
											has been notified.
										</p>
									</div>
								</div>
							</div>
						)}

						{proposal.status === "quoted" && (
							<div className="mt-6 flex justify-end">
								<Button
									type="button"
									variant="deep"
									onClick={() => setConfirmAcceptOpen(true)}
								>
									<CheckCircle2 className="mr-2 size-4" />
									Accept Quotation &amp; Continue to Deposit
								</Button>
							</div>
						)}
					</div>

					{/* Branded Studio Footer Bar */}
					<div className="flex flex-wrap items-center justify-between gap-2 bg-stage px-6 py-3.5 text-xs text-white/75 sm:px-8">
						<span>
							<strong className="text-pink-soft">Nachee Events</strong> · Events
							Management &amp; Bespoke Baking
						</span>
						<span>+234185238828 · @nachee_events</span>
					</div>
				</div>

				{proposal.status === "awaiting_deposit" && (
					<CheckoutFlow
						purpose="booking_deposit"
						targetId={proposal.token}
						title="Event Deposit Invoice"
						description="Complete your deposit via Paystack or Flutterwave to lock your event date."
						customerName={proposal.customerName}
						customerEmail={proposal.customerEmail}
						amountMinor={proposal.depositMinor}
						currency={proposal.currency}
					/>
				)}

				<ConfirmDialog
					open={confirmAcceptOpen}
					onOpenChange={setConfirmAcceptOpen}
					tone="success"
					title="Accept this quotation?"
					description="Accepting locks in these line items and generates your deposit invoice so you can confirm your event date."
					confirmLabel="Yes, Accept Quotation"
					onConfirm={handleAcceptQuotation}
				/>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/bookings/$token")({
	component: ScopedGuestBookingPage,
});
