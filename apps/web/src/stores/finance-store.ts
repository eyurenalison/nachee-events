import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ProposalStatus =
	| "draft"
	| "quoted"
	| "awaiting_deposit"
	| "confirmed"
	| "in_progress"
	| "completed"
	| "cancelled";

export interface QuoteLineItem {
	id: string;
	label: string;
	quantity: number;
	unitMinor: number;
	totalMinor: number;
}

export interface ClientProposal {
	id: string;
	code: string;
	token: string;
	customerName: string;
	customerEmail: string;
	customerPhone: string;
	categorySlug: string;
	eventTitle: string;
	eventDateLabel: string;
	venueLocation: string;
	guestCount: number;
	currency: "NGN" | "USD" | "GBP";
	items: QuoteLineItem[];
	totalMinor: number;
	depositMinor: number;
	termsNote: string;
	status: ProposalStatus;
	acceptedAt?: string;
	createdAt: string;
}

export interface ClientInvoice {
	id: string;
	invoiceNumber: string;
	proposalId: string;
	proposalCode: string;
	customerName: string;
	customerEmail: string;
	invoiceType: "deposit" | "balance" | "full";
	amountMinor: number;
	paidMinor: number;
	currency: "NGN" | "USD" | "GBP";
	status: "issued" | "partially_paid" | "paid" | "void";
	createdAt: string;
	paidAt?: string;
}

export interface ClientPayment {
	id: string;
	reference: string;
	proposalId?: string;
	invoiceId?: string;
	customerName: string;
	customerEmail: string;
	purpose: string;
	provider: "paystack" | "flutterwave";
	amountMinor: number;
	currency: "NGN" | "USD" | "GBP";
	status: "pending" | "succeeded" | "failed" | "refunded";
	createdAt: string;
}

export interface ClientRefund {
	id: string;
	paymentReference: string;
	amountMinor: number;
	currency: "NGN" | "USD" | "GBP";
	reason: string;
	status: "processing" | "succeeded" | "failed";
	createdAt: string;
}

const INITIAL_PROPOSALS: ClientProposal[] = [
	{
		id: "prop-1",
		code: "QT-2026-0042",
		token: "sample-client-token",
		customerName: "Amaka Okafor",
		customerEmail: "amaka@example.com",
		customerPhone: "+2348012345678",
		categorySlug: "weddings-traditional-and-white",
		eventTitle: "Sunlit Grand Wedding & 3-Tier Bespoke Cake",
		eventDateLabel: "Nov 21, 2026",
		venueLocation: "Lagos Island Pavilion",
		guestCount: 250,
		currency: "NGN",
		items: [
			{
				id: "li-1",
				label: "Full-Service Wedding Coordination & Floral Styling",
				quantity: 1,
				unitMinor: 180_000_000,
				totalMinor: 180_000_000,
			},
			{
				id: "li-2",
				label: "Sculptural 3-Tier Celebration Cake & Dessert Styling",
				quantity: 1,
				unitMinor: 45_000_000,
				totalMinor: 45_000_000,
			},
		],
		totalMinor: 225_000_000,
		depositMinor: 90_000_000,
		termsNote:
			"40% deposit secures the event date; balance due 14 days prior to event.",
		status: "quoted",
		createdAt: "Today",
	},
	{
		id: "prop-2",
		code: "QT-2026-0043",
		token: "sample-corporate-token",
		customerName: "Kola Adeyemi",
		customerEmail: "kola@example.com",
		customerPhone: "+2348098765432",
		categorySlug: "corporate-events",
		eventTitle: "Annual Executive Gala & Product Launch",
		eventDateLabel: "Dec 05, 2026",
		venueLocation: "Victoria Island Grand Hall",
		guestCount: 180,
		currency: "NGN",
		items: [
			{
				id: "li-3",
				label: "Corporate Event Production, Staging & Hospitality",
				quantity: 1,
				unitMinor: 300_000_000,
				totalMinor: 300_000_000,
			},
		],
		totalMinor: 300_000_000,
		depositMinor: 120_000_000,
		termsNote: "Deposit paid and date locked.",
		status: "confirmed",
		acceptedAt: "Today, 10:05",
		createdAt: "Today",
	},
];

const INITIAL_INVOICES: ClientInvoice[] = [
	{
		id: "inv-1",
		invoiceNumber: "INV-2026-019",
		proposalId: "prop-2",
		proposalCode: "QT-2026-0043",
		customerName: "Kola Adeyemi",
		customerEmail: "kola@example.com",
		invoiceType: "deposit",
		amountMinor: 120_000_000,
		paidMinor: 120_000_000,
		currency: "NGN",
		status: "paid",
		createdAt: "Today, 10:05",
		paidAt: "Today, 10:14",
	},
];

const INITIAL_PAYMENTS: ClientPayment[] = [
	{
		id: "pay-1",
		reference: "NCH-2026-9A81",
		proposalId: "prop-2",
		invoiceId: "inv-1",
		customerName: "Kola Adeyemi",
		customerEmail: "kola@example.com",
		purpose: "booking_deposit",
		provider: "paystack",
		amountMinor: 120_000_000,
		currency: "NGN",
		status: "succeeded",
		createdAt: "Today, 10:14",
	},
	{
		id: "pay-2",
		reference: "NCH-2026-9A82",
		proposalId: "prop-1",
		customerName: "Amaka Okafor",
		customerEmail: "amaka@example.com",
		purpose: "booking_deposit",
		provider: "flutterwave",
		amountMinor: 90_000_000,
		currency: "NGN",
		status: "pending",
		createdAt: "Today, 11:02",
	},
];

interface FinanceStoreState {
	proposals: ClientProposal[];
	invoices: ClientInvoice[];
	payments: ClientPayment[];
	refunds: ClientRefund[];
	createProposal: (
		input: Omit<ClientProposal, "id" | "code" | "token" | "createdAt">,
	) => ClientProposal;
	updateProposalStatus: (id: string, status: ProposalStatus) => void;
	acceptProposalByToken: (token: string) => {
		proposal: ClientProposal | null;
		invoice: ClientInvoice | null;
	};
	recordPaymentSuccess: (params: {
		reference: string;
		proposalTokenOrCode: string;
		provider: "paystack" | "flutterwave";
		amountMinor: number;
		currency: "NGN" | "USD" | "GBP";
	}) => void;
	reconcilePayment: (paymentId: string) => void;
	issueRefund: (paymentId: string, reason: string) => void;
}

export const useFinanceStore = create<FinanceStoreState>()(
	persist(
		(set, get) => ({
			proposals: INITIAL_PROPOSALS,
			invoices: INITIAL_INVOICES,
			payments: INITIAL_PAYMENTS,
			refunds: [],

			createProposal: (input) => {
				const rand = Math.random().toString(36).slice(2, 8);
				const code = `QT-${new Date().getFullYear()}-${rand.slice(0, 4).toUpperCase()}`;
				const token = `client-${Date.now().toString(36)}-${rand}`;
				const proposal: ClientProposal = {
					...input,
					id: `prop-${Date.now()}`,
					code,
					token,
					createdAt: new Date().toLocaleTimeString([], {
						hour: "2-digit",
						minute: "2-digit",
					}),
				};
				set((state) => ({ proposals: [proposal, ...state.proposals] }));
				return proposal;
			},

			updateProposalStatus: (id, status) => {
				set((state) => ({
					proposals: state.proposals.map((p) =>
						p.id === id ? { ...p, status } : p,
					),
				}));
			},

			acceptProposalByToken: (token) => {
				const state = get();
				const found = state.proposals.find(
					(p) => p.token === token || p.code === token,
				);
				if (!found) return { proposal: null, invoice: null };

				const nowLabel = new Date().toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				});
				const nextStatus: ProposalStatus =
					found.depositMinor > 0 ? "awaiting_deposit" : "confirmed";

				const updatedProposal: ClientProposal = {
					...found,
					status: nextStatus,
					acceptedAt: nowLabel,
				};

				// Avoid creating duplicate deposit invoice if already issued
				let invoice =
					state.invoices.find(
						(i) => i.proposalId === found.id && i.invoiceType === "deposit",
					) ?? null;

				const nextInvoices = [...state.invoices];
				if (!invoice && found.depositMinor > 0) {
					invoice = {
						id: `inv-${Date.now()}`,
						invoiceNumber: `INV-${Date.now().toString(36).toUpperCase().slice(-5)}`,
						proposalId: found.id,
						proposalCode: found.code,
						customerName: found.customerName,
						customerEmail: found.customerEmail,
						invoiceType: "deposit",
						amountMinor: found.depositMinor,
						paidMinor: 0,
						currency: found.currency,
						status: "issued",
						createdAt: nowLabel,
					};
					nextInvoices.unshift(invoice);
				}

				set({
					proposals: state.proposals.map((p) =>
						p.id === found.id ? updatedProposal : p,
					),
					invoices: nextInvoices,
				});

				return { proposal: updatedProposal, invoice };
			},

			recordPaymentSuccess: (params) => {
				const state = get();
				// Idempotent: do not duplicate if reference already succeeded
				if (
					state.payments.some(
						(p) => p.reference === params.reference && p.status === "succeeded",
					)
				) {
					return;
				}

				const nowLabel = new Date().toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				});

				const proposal = state.proposals.find(
					(p) =>
						p.token === params.proposalTokenOrCode ||
						p.code === params.proposalTokenOrCode ||
						p.id === params.proposalTokenOrCode,
				);

				const nextProposals = proposal
					? state.proposals.map((p) =>
							p.id === proposal.id
								? { ...p, status: "confirmed" as ProposalStatus }
								: p,
						)
					: state.proposals;

				let matchedInvoiceId: string | undefined;
				const nextInvoices = proposal
					? state.invoices.map((inv) => {
							if (inv.proposalId === proposal.id && inv.status !== "paid") {
								matchedInvoiceId = inv.id;
								const paidMinor = inv.paidMinor + params.amountMinor;
								return {
									...inv,
									paidMinor,
									status: (paidMinor >= inv.amountMinor
										? "paid"
										: "partially_paid") as ClientInvoice["status"],
									paidAt: nowLabel,
								};
							}
							return inv;
						})
					: state.invoices;

				const newPayment: ClientPayment = {
					id: `pay-${Date.now()}`,
					reference: params.reference,
					proposalId: proposal?.id,
					invoiceId: matchedInvoiceId,
					customerName: proposal?.customerName ?? "Guest Client",
					customerEmail: proposal?.customerEmail ?? "guest@example.com",
					purpose: "booking_deposit",
					provider: params.provider,
					amountMinor: params.amountMinor,
					currency: params.currency,
					status: "succeeded",
					createdAt: nowLabel,
				};

				set({
					proposals: nextProposals,
					invoices: nextInvoices,
					payments: [newPayment, ...state.payments],
				});
			},

			reconcilePayment: (paymentId) => {
				const state = get();
				const target = state.payments.find((p) => p.id === paymentId);
				if (!target) return;

				const nextPayments = state.payments.map((p) =>
					p.id === paymentId ? { ...p, status: "succeeded" as const } : p,
				);
				const nextProposals = target.proposalId
					? state.proposals.map((prop) =>
							prop.id === target.proposalId
								? { ...prop, status: "confirmed" as ProposalStatus }
								: prop,
						)
					: state.proposals;
				const nextInvoices = target.proposalId
					? state.invoices.map((inv) =>
							inv.proposalId === target.proposalId
								? {
										...inv,
										paidMinor: inv.amountMinor,
										status: "paid" as const,
									}
								: inv,
						)
					: state.invoices;

				set({
					payments: nextPayments,
					proposals: nextProposals,
					invoices: nextInvoices,
				});
			},

			issueRefund: (paymentId, reason) => {
				const state = get();
				const target = state.payments.find((p) => p.id === paymentId);
				if (!target) return;

				set({
					payments: state.payments.map((p) =>
						p.id === paymentId ? { ...p, status: "refunded" as const } : p,
					),
					refunds: [
						{
							id: `ref-${Date.now()}`,
							paymentReference: target.reference,
							amountMinor: target.amountMinor,
							currency: target.currency,
							reason,
							status: "succeeded",
							createdAt: "Just now",
						},
						...state.refunds,
					],
				});
			},
		}),
		{
			name: "nachee-finance-store-v1",
		},
	),
);
