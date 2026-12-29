import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import type { ClientInvoice, ClientProposal } from "@/stores/finance-store";

function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

let cachedLogoDataUrl: string | null = null;

async function getEmbeddedLogoUrl(): Promise<string> {
	const fallbackUrl =
		typeof window === "undefined"
			? "/brand/logo-horizontal-light.png"
			: `${window.location.origin}/brand/logo-horizontal-light.png`;

	if (cachedLogoDataUrl) return cachedLogoDataUrl;

	try {
		const res = await fetch(fallbackUrl);
		if (!res.ok) return fallbackUrl;
		const blob = await res.blob();
		const dataUrl = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onloadend = () => resolve(String(reader.result ?? fallbackUrl));
			reader.onerror = () => reject(new Error("Failed to read logo blob"));
			reader.readAsDataURL(blob);
		});
		cachedLogoDataUrl = dataUrl;
		return dataUrl;
	} catch {
		return fallbackUrl;
	}
}

/**
 * Triggers a clean print-to-PDF dialog using a hidden iframe with the logo embedded
 * as a data URI so popup blockers never interfere and the logo renders 100% of the time.
 */
async function printBrandedHtml(
	title: string,
	buildHtmlBody: (logoSrc: string) => string,
) {
	const logoSrc = await getEmbeddedLogoUrl();
	const htmlBody = buildHtmlBody(logoSrc);
	const fullHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; font-family: 'Nunito Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color: #1C1C1C; background: #FFFFFF; }
  .sheet { max-width: 780px; margin: 0 auto; border: 1px solid #E5DFD5; }
  .header { background: #3B1554; color: #FFFFFF; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #F7D9E8; }
  .logo { height: 52px; width: auto; display: block; }
  .doc-meta { text-align: right; }
  .doc-eyebrow { font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; color: #F7D9E8; font-weight: 700; margin: 0 0 4px 0; }
  .doc-code { font-size: 18px; font-weight: 700; margin: 0; }
  .badge { display: inline-block; margin-top: 6px; padding: 3px 10px; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; background: #F7D9E8; color: #3B1554; }
  .badge-paid { background: #DCFCE7; color: #166534; }
  .body { padding: 28px 32px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
  .box { background: #F6F3EE; border: 1px solid #E5DFD5; padding: 14px 16px; }
  .box-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #6B2D8B; font-weight: 700; margin: 0 0 6px 0; }
  .box-title { font-size: 15px; font-weight: 700; margin: 0 0 4px 0; color: #1C1C1C; }
  .box-text { font-size: 12px; color: #4A4540; margin: 2px 0; line-height: 1.5; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th { background: #3B1554; color: #FFFFFF; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; padding: 10px 12px; text-align: left; }
  th.num, td.num { text-align: right; }
  td { padding: 11px 12px; border-bottom: 1px solid #E5DFD5; font-size: 13px; }
  .totals { margin-top: 16px; margin-left: auto; width: 320px; border: 1px solid #3B1554; }
  .totals-row { display: flex; justify-content: space-between; padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #E5DFD5; }
  .totals-row.grand { background: #3B1554; color: #FFFFFF; font-weight: 700; font-size: 15px; border-bottom: none; }
  .totals-row.deposit { background: #F7D9E8; color: #3B1554; font-weight: 700; border-bottom: none; }
  .terms { margin-top: 22px; padding: 12px 14px; background: #FAF8F5; border-left: 3px solid #6B2D8B; font-size: 12px; color: #4A4540; line-height: 1.5; }
  .footer { background: #1C1C1C; color: #E5DFD5; padding: 16px 32px; font-size: 11px; display: flex; justify-content: space-between; align-items: center; }
  .footer strong { color: #F7D9E8; }
</style>
</head>
<body>${htmlBody}</body>
</html>`;

	const iframe = document.createElement("iframe");
	iframe.style.position = "fixed";
	iframe.style.right = "0";
	iframe.style.bottom = "0";
	iframe.style.width = "0";
	iframe.style.height = "0";
	iframe.style.border = "0";
	document.body.appendChild(iframe);

	const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
	if (!doc) {
		iframe.remove();
		return;
	}
	doc.open();
	doc.write(fullHtml);
	doc.close();

	const triggerPrint = () => {
		iframe.contentWindow?.focus();
		iframe.contentWindow?.print();
		window.setTimeout(() => iframe.remove(), 1500);
	};

	const img = doc.querySelector("img");
	if (img && !img.complete) {
		img.onload = triggerPrint;
		img.onerror = triggerPrint;
	} else {
		window.setTimeout(triggerPrint, 120);
	}
}

export function downloadBrandedQuotation(
	proposal: ClientProposal,
	invoice?: ClientInvoice,
) {
	const isConfirmed =
		proposal.status === "confirmed" || proposal.status === "completed";

	const rowsHtml = proposal.items
		.map(
			(item) => `<tr>
				<td><strong>${escapeHtml(item.label)}</strong></td>
				<td class="num">${item.quantity}</td>
				<td class="num">${escapeHtml(formatMinorCurrency(item.unitMinor, proposal.currency))}</td>
				<td class="num"><strong>${escapeHtml(formatMinorCurrency(item.totalMinor, proposal.currency))}</strong></td>
			</tr>`,
		)
		.join("");

	const body = (logoUrl: string) => `
	<div class="sheet">
		<div class="header">
			<img src="${escapeHtml(logoUrl)}" alt="Nachee Events" class="logo" />
			<div class="doc-meta">
				<p class="doc-eyebrow">Official Client Quotation</p>
				<p class="doc-code">${escapeHtml(proposal.code)}</p>
				<span class="badge ${isConfirmed ? "badge-paid" : ""}">${escapeHtml(proposal.status.replace("_", " "))}</span>
			</div>
		</div>
		<div class="body">
			<div class="grid-2">
				<div class="box">
					<p class="box-label">Prepared For</p>
					<p class="box-title">${escapeHtml(proposal.customerName)}</p>
					<p class="box-text">${escapeHtml(proposal.customerEmail)}</p>
					<p class="box-text">${escapeHtml(proposal.customerPhone)}</p>
				</div>
				<div class="box">
					<p class="box-label">Event Details</p>
					<p class="box-title">${escapeHtml(proposal.eventTitle)}</p>
					<p class="box-text">Date: ${escapeHtml(proposal.eventDateLabel)} · Guests: ${proposal.guestCount}</p>
					<p class="box-text">Venue: ${escapeHtml(proposal.venueLocation)}</p>
				</div>
			</div>

			<table>
				<thead>
					<tr>
						<th>Service / Deliverable</th>
						<th class="num">Qty</th>
						<th class="num">Unit Price</th>
						<th class="num">Amount</th>
					</tr>
				</thead>
				<tbody>${rowsHtml}</tbody>
			</table>

			<div class="totals">
				<div class="totals-row grand">
					<span>Total Quotation</span>
					<span>${escapeHtml(formatMinorCurrency(proposal.totalMinor, proposal.currency))}</span>
				</div>
				${
					proposal.depositMinor > 0
						? `<div class="totals-row deposit">
					<span>Deposit Required</span>
					<span>${escapeHtml(formatMinorCurrency(proposal.depositMinor, proposal.currency))}</span>
				</div>`
						: ""
				}
				${
					invoice
						? `<div class="totals-row">
					<span>Invoice ${escapeHtml(invoice.invoiceNumber)}</span>
					<span><strong>${escapeHtml(invoice.status.toUpperCase())}</strong></span>
				</div>`
						: ""
				}
			</div>

			${
				proposal.termsNote
					? `<div class="terms"><strong>Terms &amp; Notes:</strong> ${escapeHtml(proposal.termsNote)}</div>`
					: ""
			}
		</div>
		<div class="footer">
			<span><strong>Nachee Events</strong> · Events Management &amp; Bespoke Baking</span>
			<span>+234185238828 · @nachee_events</span>
		</div>
	</div>`;

	void printBrandedHtml(`Nachee-Events-Quotation-${proposal.code}`, body);
}

export function downloadBrandedReceipt(params: {
	reference: string;
	customerName: string;
	customerEmail: string;
	amountMinor: number;
	currency: string;
	provider: string;
	status: string;
	paidAt: string;
	eventTitle?: string;
	quoteCode?: string;
}) {
	const body = (logoUrl: string) => `
	<div class="sheet">
		<div class="header">
			<img src="${escapeHtml(logoUrl)}" alt="Nachee Events" class="logo" />
			<div class="doc-meta">
				<p class="doc-eyebrow">Official Payment Receipt</p>
				<p class="doc-code">${escapeHtml(params.reference)}</p>
				<span class="badge badge-paid">${escapeHtml(params.status.toUpperCase())}</span>
			</div>
		</div>
		<div class="body">
			<div class="grid-2">
				<div class="box">
					<p class="box-label">Received From</p>
					<p class="box-title">${escapeHtml(params.customerName)}</p>
					<p class="box-text">${escapeHtml(params.customerEmail)}</p>
				</div>
				<div class="box">
					<p class="box-label">Payment Verification</p>
					<p class="box-title">${escapeHtml(formatMinorCurrency(params.amountMinor, params.currency))}</p>
					<p class="box-text">Gateway: ${escapeHtml(params.provider.toUpperCase())}</p>
					<p class="box-text">Recorded: ${escapeHtml(params.paidAt)}</p>
				</div>
			</div>

			<table>
				<thead>
					<tr>
						<th>Description</th>
						<th>Reference</th>
						<th class="num">Amount Paid</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td><strong>${escapeHtml(params.eventTitle ?? "Nachee Events Service Payment")}</strong>${params.quoteCode ? ` (${escapeHtml(params.quoteCode)})` : ""}</td>
						<td>${escapeHtml(params.reference)}</td>
						<td class="num"><strong>${escapeHtml(formatMinorCurrency(params.amountMinor, params.currency))}</strong></td>
					</tr>
				</tbody>
			</table>

			<div class="terms">
				<strong>Thank you for choosing Nachee Events.</strong> This receipt confirms verified payment received through our authorized payment gateway. Please retain for your records.
			</div>
		</div>
		<div class="footer">
			<span><strong>Nachee Events</strong> · Events Management &amp; Bespoke Baking</span>
			<span>+234185238828 · @nachee_events</span>
		</div>
	</div>`;

	void printBrandedHtml(`Nachee-Events-Receipt-${params.reference}`, body);
}

export function downloadBrandedInvoice(
	invoice: ClientInvoice,
	proposal?: ClientProposal,
) {
	if (proposal) {
		downloadBrandedQuotation(proposal, invoice);
		return;
	}
	downloadBrandedReceipt({
		reference: invoice.invoiceNumber,
		customerName: invoice.customerName,
		customerEmail: invoice.customerEmail,
		amountMinor: invoice.amountMinor,
		currency: invoice.currency,
		provider: "Nachee Invoice",
		status: invoice.status,
		paidAt: invoice.paidAt ?? invoice.createdAt,
		quoteCode: invoice.proposalCode,
	});
}
