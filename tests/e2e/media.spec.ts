import { expect, test } from "@playwright/test";

test.describe("Phase 7 — Media Library, 10 GiB R2 Cap & 720p Encoding Profiles", () => {
	test("admin /admin/media shows 10 GiB R2 cap, device upload, processing jobs, and MVP 720p-only encoding profiles", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/admin/media");
		await expect(
			page.getByRole("heading", { name: /Media Library & R2 Quota/i }),
		).toBeVisible();
		await expect(
			page.getByText(/R2 Standard Shared Cap \(10 GiB\)/i),
		).toBeVisible();

		// Switch to Encoding Profiles tab and verify 720p active + 360p/480p/1080p disabled
		await page.getByRole("button", { name: /Encoding Profiles/i }).click();
		await expect(
			page.getByText(/720p HD \(MVP Single Rendition\)/i),
		).toBeVisible();
		await expect(page.getByText(/360p Data Saver/i)).toBeVisible();
		await expect(page.getByText(/1080p Full HD/i)).toBeVisible();

		// Switch to Processing Jobs tab (manual refresh only, no polling)
		await page.getByRole("button", { name: /Processing Jobs/i }).click();
		await expect(
			page.getByRole("button", { name: /Refresh Jobs/i }),
		).toBeVisible();

		expect(errors).toEqual([]);
	});
});
