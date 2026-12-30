import { expect, test } from "@playwright/test";

test.describe("Phase 8 — Admin System Operations, Staff RBAC, Audit & Quotas", () => {
	test("admin /admin/system manages staff MFA, redacted audit logs, R2 10 GiB cap, and dead-letter replay", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/admin/system");
		await expect(
			page.getByRole("heading", {
				name: /Users, Roles, Audit & System Health/i,
			}),
		).toBeVisible();
		await expect(page.getByText(/MFA VERIFIED/i).first()).toBeVisible();

		// Audit Log tab
		await page.getByRole("button", { name: /Audit Log/i }).click();
		await expect(page.getByText(/\[REDACTED\]/i)).toBeVisible();

		// Quotas, Cache & Jobs tab + Replay Job
		await page.getByRole("button", { name: /Quotas, Cache & Jobs/i }).click();
		await expect(page.getByText(/10\.0 GiB/i).first()).toBeVisible();
		await page.getByRole("button", { name: /Replay Job/i }).click();
		await expect(page.getByText(/requeued/i)).toBeVisible();

		expect(errors).toEqual([]);
	});
});
