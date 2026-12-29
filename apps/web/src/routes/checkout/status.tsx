import { BrandLogo, Button } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Clock, Download } from "lucide-react";
import { useEffect } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import { usePageSeo } from "@/lib/api";
import { downloadBrandedReceipt } from "@/lib/branded-documents";
import { useFinanceStore } from "@/stores/finance-store";

function CheckoutStatusPage() {
	const search = Route.useSearch() as {
		reference?: string;
		target?: string;
		status?: string;
		provider?: string;
		amount?: string;
		currency?: string;
		mode?: string;
	};

	const { proposals, recordPaymentSuccess } = useFinanceStore();

	const status =
		search.status ?? (search.mode === "sandbox" ? "succeeded" : "pending");
	const reference = search.reference ?? "NCH-PENDING";
	const amountMinor = Number(search.amount ?? 0);
	const currency = (search.currency ?? "NGN") as "NGN" | "USD" | "GBP";
	const provider =
		search.provider === "flutterwave" ? "flutterwave" : "paystack";

	const matchedProposal = search.target
		? proposals.find(
				(p) => p.token === search.target || p.code === search.target,
			)
		: undefined;

	useEffect(() => {
		if (
			status === "succeeded" &&
			search.target &&
			reference !== "NCH-PENDING"
		) {
			recordPaymentSuccess({
				reference,
				proposalTokenOrCode: search.target,
				provider,
				amountMinor: Math.max(amountMinor, 0),
				currency,
			});
		}
	}, [
		status,
		search.target,
		reference,
		provider,
		amountMinor,
		currency,
		recordPaymentSuccess,
	]);

	usePageSeo({
		title: "Payment Status | Nachee Events",
		description: "Verified payment status for your Nachee Events transaction.",
		canonicalPath: "/checkout/status",
	});

	const isSuccess = status === "succeeded";
	const isFailed = status === "failed";

	return (
		<div className="bg-editorial px-4 py-14 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-xl overflow-hidden border border-purple-deep/30 bg-canvas shadow-sm">
				{/* Branded Deep Plum Header with Logo */}
				<div className="flex items-center justify-between border-b-4 border-pink-soft bg-purple-deep px-6 py-5 text-white">
					<BrandLogo variant="lockup-light" />
					<span className="text-mono-meta text-pink-soft">
						{search.provider ? `${search.provider}` : "Receipt"}
					</span>
				</div>

				<div className="p-8 text-center">
					<div className="mx-auto inline-flex size-14 items-center justify-center border border-purple-brand/30 bg-blush/50 text-purple-deep">
						{isSuccess ? (
							<CheckCircle2 className="size-7 text-emerald-700" />
						) : isFailed ? (
							<AlertTriangle className="size-7 text-rose-700" />
						) : (
							<Clock className="size-7 text-purple-deep" />
						)}
					</div>

					<h1 className="text-heading-section mt-4 text-ink">
						{isSuccess
							? "Payment Confirmed"
							: isFailed
								? "Payment Could Not Be Completed"
								: "Awaiting Gateway Confirmation"}
					</h1>
					<p className="mt-3 text-sm leading-relaxed text-ink-secondary">
						{isSuccess
							? "Your payment has been verified and recorded. Your booking and invoice status have been updated to Confirmed / Paid."
							: isFailed
								? "No charge was confirmed. You can retry with Paystack or Flutterwave or contact our team on WhatsApp."
								: "Your transaction is being verified with the payment provider. Please do not pay twice — we will email your receipt as soon as verification completes."}
					</p>

					<div className="mt-6 space-y-2 border border-border-subtle bg-editorial p-4 text-left text-xs">
						<div className="flex justify-between">
							<span className="text-ink-muted">Reference</span>
							<span className="font-mono font-semibold text-ink">
								{reference}
							</span>
						</div>
						{amountMinor > 0 && (
							<div className="flex justify-between">
								<span className="text-ink-muted">Amount</span>
								<span className="font-mono font-semibold text-ink">
									{formatMinorCurrency(amountMinor, currency)}
								</span>
							</div>
						)}
						<div className="flex justify-between">
							<span className="text-ink-muted">Status</span>
							<span className="font-mono font-semibold uppercase text-purple-deep">
								{status}
							</span>
						</div>
					</div>

					<div className="mt-8 flex flex-wrap justify-center gap-3">
						{isSuccess && (
							<Button
								type="button"
								variant="deep"
								onClick={() =>
									downloadBrandedReceipt({
										reference,
										customerName:
											matchedProposal?.customerName ?? "Nachee Events Client",
										customerEmail: matchedProposal?.customerEmail ?? "",
										amountMinor: Math.max(amountMinor, 0),
										currency,
										provider,
										status: "paid",
										paidAt: new Date().toLocaleString(),
										eventTitle: matchedProposal?.eventTitle,
										quoteCode: matchedProposal?.code,
									})
								}
							>
								<Download className="mr-2 size-4" />
								Download Receipt (PDF)
							</Button>
						)}
						{search.target && (
							<Button asChild variant="outline">
								<Link to="/bookings/$token" params={{ token: search.target }}>
									View Updated Quotation
								</Link>
							</Button>
						)}
						{!search.target && (
							<Button asChild variant="outline">
								<Link to="/">Return Home</Link>
							</Button>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/checkout/status")({
	component: CheckoutStatusPage,
});
