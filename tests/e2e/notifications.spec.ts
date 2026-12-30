import { expect, test } from "@playwright/test";

test.describe("Phase 8 — Admin Campaigns & Learner Notifications Inbox", () => {
	test("admin /admin/notifications composes segmented campaigns with branded preview and zero shop segmentation", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/admin/notifications");
		await expect(
			page.getByRole("heading", {
				name: /Notifications, Email & Campaigns/i,
			}),
		).toBeVisible();

		// Open Email Campaign Studio and confirm rich text editor, learner multi-select, and zero shop segmentation
		await page.getByRole("button", { name: /New Campaign/i }).click();
		await expect(page.getByText(/Branded Email Preview/i)).toBeVisible();
		await expect(page.getByTestId("email-rich-editor")).toBeVisible();
		const segmentSelect = page.getByLabel(/Recipient Segment/i);
		const optionsText = await segmentSelect.textContent();
		expect(optionsText).toContain("All Verified Learners");
		expect(optionsText).not.toMatch(/\b(shop|cart|order|product)\b/i);

		// Switch to Single or Multiple Learners selector
		await page
			.getByRole("button", { name: /Single or Multiple Learners/i })
			.click();
		await expect(page.getByText("Adaora Nwosu")).toBeVisible();
		await page.getByRole("button", { name: /Back to Campaigns/i }).click();

		// Blocked & Bounced tab
		await page.getByRole("button", { name: /Blocked & Bounced/i }).click();
		await expect(page.getByText("bounced-guest@example.com")).toBeVisible();

		expect(errors).toEqual([]);
	});

	test("learner login opens modern My Learning dashboard and notifications inbox", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("http://127.0.0.1:4174/login");
		await page
			.getByRole("button", { name: /Quick Demo Learner Sign In/i })
			.click();
		await expect(
			page.getByRole("heading", { name: /Welcome back, Adaora/i }),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: /Resume Lesson/i }),
		).toBeVisible();

		await page.goto("http://127.0.0.1:4174/notifications");
		await expect(
			page.getByRole("heading", { name: /Notifications & Preferences/i }),
		).toBeVisible();

		await page.getByRole("button", { name: /Mark All Read/i }).click();
		await expect(page.getByText(/Inbox \(0 unread\)/i)).toBeVisible();

		await page.getByRole("button", { name: /Preferences & Consent/i }).click();
		await expect(
			page.getByText(/Marketing & New Cohort Invitations/i),
		).toBeVisible();

		expect(errors).toEqual([]);
	});
});
