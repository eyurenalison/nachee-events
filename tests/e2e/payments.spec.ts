import { expect, test } from "@playwright/test";

test.describe("Phase 5 — Payments, Refunds, Reconciliation & Checkout Status", () => {
	test("admin /admin/payments supports gateway verification, audited refund dialog, and webhook inbox tabs", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/admin/payments");
		await expect(
			page.getByRole("heading", {
				name: /Payments, Refunds & Reconciliation/i,
			}),
		).toBeVisible();
		await expect(
			page.getByRole("navigation", { name: "Pagination" }),
		).toBeVisible();

		// Reconcile pending payment via ellipsis "..." menu
		await page
			.getByRole("button", { name: /Actions for NCH-2026-9A82/i })
			.click();
		await page.getByRole("menuitem", { name: /Verify with Gateway/i }).click();

		// Issue audited refund via ConfirmDialog (zero browser alerts)
		await page
			.getByRole("button", { name: /Actions for NCH-2026-9A81/i })
			.click();
		await page.getByRole("menuitem", { name: /Issue Refund/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page
			.getByLabel(/Refund reason/i)
			.fill("Client rescheduled under policy");
		await page.getByRole("button", { name: /Confirm Refund/i }).click();

		// Verify Refunds and Webhooks tabs render cleanly
		await page.getByRole("button", { name: /Refunds \(1\)/i }).click();
		await expect(
			page.getByRole("cell", { name: "NCH-2026-9A81" }),
		).toBeVisible();

		await page.getByRole("button", { name: /Webhooks/i }).click();
		await expect(page.getByText("evt_psk_9001")).toBeVisible();

		expect(errors).toEqual([]);
	});

	test("public /checkout/status renders succeeded, pending, and failed states clearly", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto(
			"/checkout/status?reference=NCH-TEST-1&status=succeeded&amount=90000000&currency=NGN&provider=paystack",
		);
		await expect(
			page.getByRole("heading", { name: /Payment Confirmed/i }),
		).toBeVisible();
		await expect(page.getByText("NCH-TEST-1")).toBeVisible();

		await page.goto("/checkout/status?reference=NCH-TEST-2&status=pending");
		await expect(
			page.getByRole("heading", { name: /Awaiting Gateway Confirmation/i }),
		).toBeVisible();

		await page.goto("/checkout/status?reference=NCH-TEST-3&status=failed");
		await expect(
			page.getByRole("heading", { name: /Payment Could Not Be Completed/i }),
		).toBeVisible();

		expect(errors).toEqual([]);
	});
});
