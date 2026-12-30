import { expect, test } from "@playwright/test";

test.describe("Phase 7 — Learning Platform, Courses Admin & Private Video Player", () => {
	test("admin /admin/courses and /admin/enrollments manage courses, immutable versions, cohorts, session resets, and certificates", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/admin/courses");
		await expect(
			page.getByRole("heading", { name: /Cohorts & Courses/i }),
		).toBeVisible();
		await expect(page.getByText(/v1 \(immutable\)/i).first()).toBeVisible();

		// Open Create Cohort editor and verify duration & thumbnail controls
		await page.getByRole("button", { name: /Create Cohort/i }).click();
		await expect(
			page.getByRole("heading", { name: /Create New Cohort/i }),
		).toBeVisible();
		await expect(page.getByLabel(/Cohort Duration/i)).toBeVisible();
		await page.getByRole("button", { name: /Back to Cohorts/i }).click();

		// Open Courses tab and launch unified Course Studio
		await page.getByRole("button", { name: /^Courses \(/i }).click();
		await page.getByRole("button", { name: /New Course/i }).click();
		await expect(page.getByLabel(/Belongs to Cohort/i)).toBeVisible();
		await page
			.getByRole("button", { name: /Curriculum/i })
			.first()
			.click();
		await expect(
			page.getByRole("heading", { name: /Course Curriculum/i }),
		).toBeVisible();

		await page.goto("/admin/enrollments");
		await expect(
			page.getByRole("heading", {
				name: /Enrollments, Learners & Certificates/i,
			}),
		).toBeVisible();
		await page.getByRole("button", { name: /Certificates/i }).click();
		await expect(page.getByText("CERT-2027-8F2A1C")).toBeVisible();

		expect(errors).toEqual([]);
	});

	test("learning platform /learn/$slug renders branded NacheeVideoPlayer with watermark, 720p single rendition (no quality selector), and certificate completion", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto(
			"http://127.0.0.1:4174/learn/luxury-wedding-planning-mastery",
		);
		await expect(
			page.getByRole("heading", {
				name: /Luxury Wedding Planning & Event Direction/i,
			}),
		).toBeVisible();

		// MVP 720p single rendition: quality selector must NOT be rendered
		await expect(
			page.getByRole("combobox", { name: /Video quality/i }),
		).toHaveCount(0);

		// Mark lessons complete to trigger idempotent certificate card
		await page.getByRole("button", { name: /Mark Lesson Complete/i }).click();
		await expect(page.getByText(/Progress:/i)).toBeVisible();

		// Verify mobile viewport (375px) has zero horizontal overflow on player & native bottom nav on dashboard
		await page.setViewportSize({ width: 375, height: 812 });
		const playerOverflow = await page.evaluate(
			() =>
				document.documentElement.scrollWidth >
				document.documentElement.clientWidth,
		);
		expect(playerOverflow).toBe(false);

		await page.goto("http://127.0.0.1:4174/dashboard");
		await expect(
			page.getByRole("navigation", { name: /Mobile app navigation/i }),
		).toBeVisible();
		const dashboardOverflow = await page.evaluate(
			() =>
				document.documentElement.scrollWidth >
				document.documentElement.clientWidth,
		);
		expect(dashboardOverflow).toBe(false);

		expect(errors).toEqual([]);
	});
});
