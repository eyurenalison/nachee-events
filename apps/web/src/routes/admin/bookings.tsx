import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	EVENT_SERVICE_CATEGORIES,
	Input,
	Label,
	PaginationBar,
	Textarea,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	Copy,
	Download,
	ExternalLink,
	FileText,
	MoreHorizontal,
	Plus,
	Receipt,
	Trash2,
	X,
} from "lucide-react";
import { useState } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import { apiFetch } from "@/lib/api";
import {
	downloadBrandedInvoice,
	downloadBrandedQuotation,
} from "@/lib/branded-documents";
import {
	type ClientProposal,
	type ProposalStatus,
	useFinanceStore,
} from "@/stores/finance-store";

interface DraftLineItem {
	id: string;
	label: string;
	quantity: number;
	unitNaira: string;
}

function AdminBookingsPage() {
	const { proposals, invoices, createProposal, updateProposalStatus } =
		useFinanceStore();

	const [tab, setTab] = useState<"proposals" | "invoices">("proposals");
	const [showBuilder, setShowBuilder] = useState(false);
	const [cancelTarget, setCancelTarget] = useState<ClientProposal | null>(null);

	// Intuitive Quote / Invoice Builder state
	const [customerName, setCustomerName] = useState("");
	const [customerEmail, setCustomerEmail] = useState("");
	const [customerPhone, setCustomerPhone] = useState("");
	const [categorySlug, setCategorySlug] = useState(
		EVENT_SERVICE_CATEGORIES[0]?.slug ?? "weddings-traditional-and-white",
	);
	const [eventTitle, setEventTitle] = useState("");
	const [eventDateLabel, setEventDateLabel] = useState("");
	const [venueLocation, setVenueLocation] = useState("");
	const [guestCount, setGuestCount] = useState("150");
	const [depositPercent, setDepositPercent] = useState("40");
	const [termsNote, setTermsNote] = useState(
		"Deposit secures your event date. Remaining balance is due 14 days before the event.",
	);
	const [lineItems, setLineItems] = useState<DraftLineItem[]>([
		{
			id: "draft-1",
			label: "Full Event Coordination & Styling",
			quantity: 1,
			unitNaira: "500000",
		},
	]);

	const proposalsPage = usePagination(proposals, 10);
	const invoicesPage = usePagination(invoices, 10);

	const computedItems = lineItems.map((item) => {
		const unitMinor = Math.max(
			0,
			Math.round((Number(item.unitNaira) || 0) * 100),
		);
		const qty = Math.max(1, Number(item.quantity) || 1);
		return {
			id: item.id,
			label: item.label.trim() || "Service Item",
			quantity: qty,
			unitMinor,
			totalMinor: unitMinor * qty,
		};
	});

	const totalMinor = computedItems.reduce((sum, i) => sum + i.totalMinor, 0);
	const depositPct = Math.min(100, Math.max(0, Number(depositPercent) || 0));
	const depositMinor = Math.round((totalMinor * depositPct) / 100);

	function addLineItem() {
		setLineItems((prev) => [
			...prev,
			{
				id: `draft-${Date.now()}`,
				label: "",
				quantity: 1,
				unitNaira: "0",
			},
		]);
	}

	async function handleCreateProposal(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!customerName.trim() || !eventTitle.trim()) return;
		if (totalMinor <= 0) {
			toast.error("Please add at least one item with a price above ₦0.");
			return;
		}

		const created = createProposal({
			customerName: customerName.trim(),
			customerEmail: customerEmail.trim() || "client@example.com",
			customerPhone: customerPhone.trim() || "+2348000000000",
			categorySlug,
			eventTitle: eventTitle.trim(),
			eventDateLabel: eventDateLabel.trim() || "Date TBD",
			venueLocation: venueLocation.trim() || "Venue TBD",
			guestCount: Math.max(1, Number(guestCount) || 50),
			currency: "NGN",
			items: computedItems,
			totalMinor,
			depositMinor,
			termsNote: termsNote.trim(),
			status: "quoted",
		});

		try {
			await apiFetch("/v1/admin/bookings", {
				method: "POST",
				body: JSON.stringify({
					customerName: created.customerName,
					customerEmail: created.customerEmail,
					customerPhone: created.customerPhone,
					categorySlug: created.categorySlug,
					eventTitle: created.eventTitle,
					eventDateLabel: created.eventDateLabel,
					venueLocation: created.venueLocation,
					guestCount: created.guestCount,
				}),
			});
		} catch {
			// Local preview store already persisted cleanly
		}

		setShowBuilder(false);
		setCustomerName("");
		setCustomerEmail("");
		setCustomerPhone("");
		setEventTitle("");
		setEventDateLabel("");
		setVenueLocation("");
		setLineItems([
			{
				id: `draft-${Date.now()}`,
				label: "Full Event Coordination & Styling",
				quantity: 1,
				unitNaira: "500000",
			},
		]);
		proposalsPage.setPage(1);
		toast.success(
			`Quote ${created.code} created! Share the unique client link from the row menu.`,
		);
	}

	async function handleStatusChange(id: string, status: ProposalStatus) {
		updateProposalStatus(id, status);
		try {
			await apiFetch(`/v1/admin/bookings/${id}/status`, {
				method: "PATCH",
				body: JSON.stringify({ status }),
			});
		} catch {
			// Local store synced
		}
		toast.success(`Status updated to ${status.replace("_", " ")}.`);
	}

	return (
		<div className="space-y-6">
			{/* Clear Header */}
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Client Service Proposals
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Quotes, Invoices &amp; Bookings
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Create itemized quotations with custom amounts, send a unique client
						link, and watch status update automatically when the client accepts
						or pays.
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Button
						type="button"
						variant="deep"
						onClick={() => setShowBuilder((v) => !v)}
					>
						{showBuilder ? (
							<>
								<X className="mr-2 size-4" /> Close Builder
							</>
						) : (
							<>
								<Plus className="mr-2 size-4" /> New Quote / Invoice
							</>
						)}
					</Button>
				</div>
			</div>

			{/* Clean Guided Quote & Invoice Builder */}
			{showBuilder && (
				<form
					onSubmit={handleCreateProposal}
					className="space-y-6 border-2 border-purple-deep bg-canvas p-6"
				>
					<div className="border-b border-border-subtle pb-4">
						<h2 className="text-lg font-bold text-ink">
							Create Client Quotation &amp; Invoice
						</h2>
						<p className="text-xs text-ink-muted">
							Add the client details, service items, and prices. A unique client
							link will be generated automatically.
						</p>
					</div>

					{/* Client & Event Details */}
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						<div className="space-y-1.5">
							<Label htmlFor="q-name">Client Name *</Label>
							<Input
								id="q-name"
								placeholder="e.g. Tunde Bakare"
								value={customerName}
								onChange={(e) => setCustomerName(e.target.value)}
								required
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="q-email">Client Email *</Label>
							<Input
								id="q-email"
								type="email"
								placeholder="tunde@example.com"
								value={customerEmail}
								onChange={(e) => setCustomerEmail(e.target.value)}
								required
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="q-phone">Client Phone / WhatsApp</Label>
							<Input
								id="q-phone"
								placeholder="+2348012345678"
								value={customerPhone}
								onChange={(e) => setCustomerPhone(e.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="q-title">Event / Service Title *</Label>
							<Input
								id="q-title"
								placeholder="e.g. Golden Jubilee Celebration & 3-Tier Cake"
								value={eventTitle}
								onChange={(e) => setEventTitle(e.target.value)}
								required
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="q-cat">Service Category</Label>
							<select
								id="q-cat"
								value={categorySlug}
								onChange={(e) => setCategorySlug(e.target.value)}
								className="min-h-11 w-full border border-border-subtle bg-canvas px-3 text-sm text-ink"
							>
								{EVENT_SERVICE_CATEGORIES.map((c) => (
									<option key={c.id} value={c.slug}>
										{c.name}
									</option>
								))}
							</select>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1.5">
								<Label htmlFor="q-date">Event Date</Label>
								<Input
									id="q-date"
									placeholder="e.g. Dec 12, 2026"
									value={eventDateLabel}
									onChange={(e) => setEventDateLabel(e.target.value)}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="q-guests">Guests</Label>
								<Input
									id="q-guests"
									type="number"
									min="1"
									value={guestCount}
									onChange={(e) => setGuestCount(e.target.value)}
								/>
							</div>
						</div>
					</div>

					{/* Dynamic Custom Line Items */}
					<div className="space-y-3 border-t border-border-subtle pt-5">
						<div className="flex items-center justify-between">
							<div>
								<h3 className="text-sm font-semibold text-ink">
									Service Items &amp; Amounts (₦ NGN)
								</h3>
								<p className="text-xs text-ink-muted">
									Add every deliverable, cake, decor, or coordination fee.
								</p>
							</div>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={addLineItem}
							>
								<Plus className="mr-1.5 size-3.5" /> Add Item
							</Button>
						</div>

						<div className="space-y-2.5">
							{lineItems.map((item, idx) => (
								<div
									key={item.id}
									className="grid gap-3 border border-border-subtle bg-editorial/60 p-3 sm:grid-cols-12 sm:items-end"
								>
									<div className="space-y-1 sm:col-span-6">
										<Label htmlFor={`item-label-${item.id}`}>
											Item {idx + 1} Description
										</Label>
										<Input
											id={`item-label-${item.id}`}
											placeholder="e.g. 3-Tier Bespoke Cake"
											value={item.label}
											onChange={(e) =>
												setLineItems((prev) =>
													prev.map((li) =>
														li.id === item.id
															? { ...li, label: e.target.value }
															: li,
													),
												)
											}
											required
										/>
									</div>
									<div className="space-y-1 sm:col-span-2">
										<Label htmlFor={`item-qty-${item.id}`}>Qty</Label>
										<Input
											id={`item-qty-${item.id}`}
											type="number"
											min="1"
											value={item.quantity}
											onChange={(e) =>
												setLineItems((prev) =>
													prev.map((li) =>
														li.id === item.id
															? {
																	...li,
																	quantity: Math.max(
																		1,
																		Number(e.target.value) || 1,
																	),
																}
															: li,
													),
												)
											}
										/>
									</div>
									<div className="space-y-1 sm:col-span-3">
										<Label htmlFor={`item-price-${item.id}`}>
											Unit Price (₦)
										</Label>
										<Input
											id={`item-price-${item.id}`}
											type="number"
											min="0"
											step="100"
											placeholder="500000"
											value={item.unitNaira}
											onChange={(e) =>
												setLineItems((prev) =>
													prev.map((li) =>
														li.id === item.id
															? { ...li, unitNaira: e.target.value }
															: li,
													),
												)
											}
											required
										/>
									</div>
									<div className="flex justify-end sm:col-span-1">
										<button
											type="button"
											disabled={lineItems.length <= 1}
											aria-label={`Remove item ${idx + 1}`}
											onClick={() =>
												setLineItems((prev) =>
													prev.filter((li) => li.id !== item.id),
												)
											}
											className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink-muted hover:text-rose-700 disabled:opacity-30 cursor-pointer"
										>
											<Trash2 className="size-4" />
										</button>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Deposit & Summary */}
					<div className="grid gap-5 border-t border-border-subtle pt-5 lg:grid-cols-12">
						<div className="space-y-3 lg:col-span-7">
							<div className="grid gap-3 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="q-venue">Venue / Location</Label>
									<Input
										id="q-venue"
										placeholder="e.g. Victoria Island, Lagos"
										value={venueLocation}
										onChange={(e) => setVenueLocation(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="q-deposit">Deposit Required (%)</Label>
									<Input
										id="q-deposit"
										type="number"
										min="0"
										max="100"
										value={depositPercent}
										onChange={(e) => setDepositPercent(e.target.value)}
									/>
								</div>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="q-terms">Payment Terms &amp; Notes</Label>
								<Textarea
									id="q-terms"
									rows={2}
									value={termsNote}
									onChange={(e) => setTermsNote(e.target.value)}
								/>
							</div>
						</div>

						<div className="flex flex-col justify-between border border-ink bg-editorial p-4 lg:col-span-5">
							<div className="space-y-2 text-sm">
								<div className="flex justify-between">
									<span className="text-ink-muted">Total Quotation</span>
									<span className="font-display text-lg font-bold text-ink">
										{formatMinorCurrency(totalMinor, "NGN")}
									</span>
								</div>
								<div className="flex justify-between border-t border-border-subtle pt-2">
									<span className="text-ink-muted">
										Deposit ({depositPct}%)
									</span>
									<span className="font-mono font-bold text-purple-deep">
										{formatMinorCurrency(depositMinor, "NGN")}
									</span>
								</div>
							</div>

							<Button type="submit" variant="deep" className="mt-4 w-full">
								Create Quote &amp; Generate Client Link
							</Button>
						</div>
					</div>
				</form>
			)}

			{/* Tab Switcher */}
			<div className="flex border-b border-border-subtle">
				<button
					type="button"
					onClick={() => setTab("proposals")}
					className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "proposals"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<FileText className="size-4" />
					Quotes &amp; Bookings ({proposals.length})
				</button>
				<button
					type="button"
					onClick={() => setTab("invoices")}
					className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "invoices"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<Receipt className="size-4" />
					Invoices ({invoices.length})
				</button>
			</div>

			{tab === "proposals" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Quote / Event</th>
									<th className="px-4 py-3">Client</th>
									<th className="px-4 py-3">Total / Deposit</th>
									<th className="px-4 py-3">Status</th>
									<th className="px-4 py-3 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{proposalsPage.pageItems.map((prop) => {
									const clientPath = `/bookings/${prop.token}`;
									return (
										<tr key={prop.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3">
												<p className="font-mono text-xs font-semibold text-purple-brand">
													{prop.code} · {prop.eventDateLabel}
												</p>
												<p className="font-semibold text-ink">
													{prop.eventTitle}
												</p>
											</td>
											<td className="px-4 py-3">
												<p className="font-medium text-ink">
													{prop.customerName}
												</p>
												<p className="text-xs text-ink-muted">
													{prop.customerEmail}
												</p>
											</td>
											<td className="px-4 py-3">
												<p className="font-mono text-sm font-semibold text-ink">
													{formatMinorCurrency(prop.totalMinor, prop.currency)}
												</p>
												<p className="font-mono text-xs text-ink-muted">
													Deposit:{" "}
													{formatMinorCurrency(
														prop.depositMinor,
														prop.currency,
													)}
												</p>
											</td>
											<td className="px-4 py-3">
												<span
													className={`text-mono-meta inline-flex px-2.5 py-0.5 uppercase ${
														prop.status === "confirmed" ||
														prop.status === "completed"
															? "bg-emerald-50 text-emerald-800"
															: prop.status === "cancelled"
																? "bg-rose-50 text-rose-700"
																: "bg-blush text-purple-deep"
													}`}
												>
													{prop.status.replace("_", " ")}
												</span>
											</td>
											<td className="px-4 py-3 text-right">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${prop.code}`}
															className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem asChild>
															<a
																href={clientPath}
																target="_blank"
																rel="noopener noreferrer"
															>
																<ExternalLink className="size-4 text-purple-brand" />
																Open Client Link
															</a>
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() => {
																void navigator.clipboard?.writeText(
																	`${window.location.origin}${clientPath}`,
																);
																toast.success("Unique client link copied!");
															}}
														>
															<Copy className="size-4 text-purple-brand" />
															Copy Client Link
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() => {
																const inv = invoices.find(
																	(i) => i.proposalId === prop.id,
																);
																downloadBrandedQuotation(prop, inv);
															}}
														>
															<Download className="size-4 text-purple-brand" />
															Download Quotation (PDF)
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															onSelect={() =>
																void handleStatusChange(prop.id, "confirmed")
															}
														>
															Mark Confirmed
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() =>
																void handleStatusChange(prop.id, "completed")
															}
														>
															Mark Completed
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															onSelect={() => setCancelTarget(prop)}
														>
															Cancel Quote
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					<PaginationBar
						page={proposalsPage.page}
						totalItems={proposalsPage.totalItems}
						pageSize={proposalsPage.pageSize}
						onPageChange={proposalsPage.setPage}
						onPageSizeChange={proposalsPage.setPageSize}
						itemLabel="quotes"
					/>
				</div>
			)}

			{tab === "invoices" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Invoice #</th>
									<th className="px-4 py-3">Client / Quote</th>
									<th className="px-4 py-3">Type</th>
									<th className="px-4 py-3">Amount</th>
									<th className="px-4 py-3">Status</th>
									<th className="px-4 py-3 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{invoicesPage.pageItems.map((inv) => {
									const matchedProp = proposals.find(
										(p) => p.id === inv.proposalId,
									);
									return (
										<tr key={inv.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3 font-mono text-xs font-semibold text-purple-brand">
												{inv.invoiceNumber}
											</td>
											<td className="px-4 py-3">
												<p className="font-medium text-ink">
													{inv.customerName}
												</p>
												<p className="font-mono text-xs text-ink-muted">
													{inv.proposalCode}
												</p>
											</td>
											<td className="px-4 py-3 text-xs capitalize text-ink-secondary">
												{inv.invoiceType}
											</td>
											<td className="px-4 py-3 font-mono text-sm font-semibold text-ink">
												{formatMinorCurrency(inv.amountMinor, inv.currency)}
											</td>
											<td className="px-4 py-3">
												<span
													className={`text-mono-meta inline-flex px-2.5 py-0.5 uppercase ${
														inv.status === "paid"
															? "bg-emerald-50 text-emerald-800"
															: "bg-blush text-purple-deep"
													}`}
												>
													{inv.status}
												</span>
											</td>
											<td className="px-4 py-3 text-right">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${inv.invoiceNumber}`}
															className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() =>
																downloadBrandedInvoice(inv, matchedProp)
															}
														>
															<Download className="size-4 text-purple-brand" />
															Download Invoice / Receipt (PDF)
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					<PaginationBar
						page={invoicesPage.page}
						totalItems={invoicesPage.totalItems}
						pageSize={invoicesPage.pageSize}
						onPageChange={invoicesPage.setPage}
						itemLabel="invoices"
					/>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(cancelTarget)}
				onOpenChange={(open) => {
					if (!open) setCancelTarget(null);
				}}
				tone="destructive"
				title="Cancel this quotation?"
				description={
					cancelTarget
						? `Cancel ${cancelTarget.code} (${cancelTarget.eventTitle})? Refunds for any paid deposits are handled separately in Payments & Refunds.`
						: ""
				}
				confirmLabel="Cancel Quote"
				onConfirm={() => {
					if (cancelTarget) {
						void handleStatusChange(cancelTarget.id, "cancelled");
					}
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/bookings")({
	component: AdminBookingsPage,
});
