import { expect, test } from "@playwright/test";

test.describe("Phase 6 — Special Events, Unified Form Builder & Guest Registration", () => {
	test("admin creates a free event with custom form questions in one unified editor; guest registers without account and admin checks them in", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		// 1. Admin creates a free event + custom form question in the unified 2-step editor
		await page.goto("/admin/events");
		await expect(
			page.getByRole("heading", { name: /Events & Registrations/i }),
		).toBeVisible();

		await page.getByRole("button", { name: /Create Event/i }).click();
		await page
			.getByLabel(/Event Title/i)
			.fill("Spring Cake Architecture Preview");
		await page.getByLabel(/Date & Time/i).fill("April 12, 2027 · 2:00 PM");

		// Switch directly to Step 2: Registration Form inside the same editor
		await page
			.getByRole("button", { name: /Customize Registration Form/i })
			.click();
		await page.getByLabel(/Question Label/i).fill("Favourite Cake Flavour");
		await page.getByRole("button", { name: /Add Question/i }).click();

		// Publish Event & Form together in one click
		await page.getByRole("button", { name: /Publish Event & Form/i }).click();
		await expect(
			page.getByText("Spring Cake Architecture Preview", { exact: true }),
		).toBeVisible();

		// 2. Guest visits public /events, opens the event, fills custom field, and registers free without an account
		await page.goto("/events");
		await expect(
			page.getByText("Spring Cake Architecture Preview", { exact: true }),
		).toBeVisible();
		await page
			.getByRole("link", { name: /Spring Cake Architecture Preview/i })
			.first()
			.click();

		await expect(page.getByLabel(/Favourite Cake Flavour/i)).toBeVisible();
		await page.getByLabel(/Full Name/i).fill("Ngozi Eze");
		await page.getByLabel(/Email Address/i).fill("ngozi@example.com");
		await page.getByLabel(/Phone \/ WhatsApp/i).fill("+2348099998888");
		await page.getByLabel(/Favourite Cake Flavour/i).fill("Red Velvet");

		const waHref = await page
			.getByRole("link", { name: /Enquire on WhatsApp/i })
			.getAttribute("href");
		expect(waHref).toMatch(/^https:\/\/wa\.me\/234185238828\?text=/);

		await page
			.getByRole("button", { name: /Confirm Free Registration/i })
			.click();
		await expect(
			page.getByRole("heading", { name: /Registration Confirmed!/i }),
		).toBeVisible();

		// 3. Admin checks Registrations tab and checks the attendee in
		await page.goto("/admin/events");
		await page.getByRole("button", { name: /Registrations/i }).click();
		await expect(page.getByText("Ngozi Eze")).toBeVisible();

		const ngoziRow = page.locator("tr").filter({ hasText: "Ngozi Eze" });
		await ngoziRow.getByRole("button", { name: /Actions for TKT-/i }).click();
		await page.getByRole("menuitem", { name: /Check In Attendee/i }).click();
		await expect(ngoziRow.getByText(/checked in/i)).toBeVisible();

		expect(errors).toEqual([]);
	});
});
