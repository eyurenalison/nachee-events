import { expect, test } from "@playwright/test";

test.describe("Phase 5 — Quotes, Invoices, Bookings & Live Client Sync", () => {
	test("admin creates a custom quote with line items & price, client accepts and pays via unique link, and status updates to CONFIRMED / PAID", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/admin/bookings");
		await expect(
			page.getByRole("heading", { name: /Quotes, Invoices & Bookings/i }),
		).toBeVisible();

		// Open the guided Quote / Invoice Builder
		await page.getByRole("button", { name: /New Quote \/ Invoice/i }).click();
		await page.getByLabel(/Client Name/i).fill("Tunde Bakare");
		await page.getByLabel(/Client Email/i).fill("tunde@example.com");
		await page
			.getByLabel(/Event \/ Service Title/i)
			.fill("Golden Jubilee Celebration");
		await page.getByLabel(/Unit Price/i).fill("750000");

		await page
			.getByRole("button", { name: /Create Quote & Generate Client Link/i })
			.click();
		await expect(page.getByText("Golden Jubilee Celebration")).toBeVisible();

		// Grab the unique client link from the ellipsis "..." menu
		await page
			.getByRole("button", { name: /Actions for QT-/i })
			.first()
			.click();
		const clientLinkHref = await page
			.getByRole("menuitem", { name: /Open Client Link/i })
			.getAttribute("href");
		expect(clientLinkHref).toMatch(/^\/bookings\/client-/);

		// Visit the unique client link, accept quotation, and complete deposit checkout
		await page.goto(clientLinkHref ?? "/bookings/sample-client-token");
		await expect(
			page.getByRole("heading", { name: /Golden Jubilee Celebration/i }),
		).toBeVisible();
		await page
			.getByRole("button", { name: /Accept Quotation & Continue to Deposit/i })
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.getByRole("button", { name: /Yes, Accept Quotation/i }).click();

		await expect(page.getByText(/Event Deposit Invoice/i)).toBeVisible();
		await page.getByRole("button", { name: /Pay ₦/i }).click();
		await page
			.getByRole("link", { name: /Continue to Hosted Checkout/i })
			.click();

		await expect(
			page.getByRole("heading", { name: /Payment Confirmed/i }),
		).toBeVisible();

		// Return to Admin Quotes & Invoices and verify status flipped to CONFIRMED
		await page.goto("/admin/bookings");
		const row = page
			.locator("tr")
			.filter({ hasText: "Golden Jubilee Celebration" });
		await expect(row.getByText(/confirmed/i)).toBeVisible();

		expect(errors).toEqual([]);
	});
});
