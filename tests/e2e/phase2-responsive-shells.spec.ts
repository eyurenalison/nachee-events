import { expect, test } from "@playwright/test";

const VIEWPORTS = [
	{ name: "mobile-320", width: 320, height: 568 },
	{ name: "mobile-375", width: 375, height: 812 },
	{ name: "mobile-390", width: 390, height: 844 },
	{ name: "tablet-768", width: 768, height: 1024 },
	{ name: "tablet-1024", width: 1024, height: 768 },
	{ name: "desktop-1440", width: 1440, height: 900 },
] as const;

test.describe("Phase 2 — Responsive Design System & Application Shells", () => {
	for (const vp of VIEWPORTS) {
		test(`Public Home renders with zero overflow, >=16px body, and zero console errors at ${vp.name}`, async ({
			page,
		}) => {
			const errors: string[] = [];
			page.on("pageerror", (err) => errors.push(err.message));
			page.on("console", (msg) => {
				if (msg.type() === "error") errors.push(msg.text());
			});

			await page.setViewportSize({ width: vp.width, height: vp.height });
			await page.goto("/");

			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

			// Zero horizontal overflow
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth > window.innerWidth + 1,
			);
			expect(overflow).toBe(false);

			// Hard typography floor: body >= 16px across all viewports including 768px tablet
			const bodyFontSize = await page.evaluate(() =>
				Number.parseFloat(getComputedStyle(document.body).fontSize),
			);
			expect(bodyFontSize).toBeGreaterThanOrEqual(16);

			// Shop must NOT exist in MVP
			const shopLinks = await page.locator('a[href*="/shop"]').count();
			expect(shopLinks).toBe(0);

			if (
				vp.name === "desktop-1440" ||
				vp.name === "tablet-768" ||
				vp.name === "mobile-390"
			) {
				await page.screenshot({
					path: `tests/artifacts/phase-2/home-${vp.name}.png`,
					fullPage: false,
				});
			}

			expect(errors).toEqual([]);
		});
	}

	test("Desktop 15-category Services Mega Menu supports click and Escape keyboard dismissal", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/");

		const trigger = page.getByRole("button", { name: "Services" });
		await trigger.click();

		const region = page.getByRole("region", {
			name: "Event service categories",
		});
		await expect(region).toBeVisible();

		// All 15 categories visible inside mega menu
		const categoryLinks = region.locator('a[href^="/services/"]');
		await expect(categoryLinks).toHaveCount(15);

		await page.screenshot({
			path: "tests/artifacts/phase-2/mega-menu-desktop-1440.png",
		});

		await page.keyboard.press("Escape");
		await expect(region).toBeHidden();
	});

	test("Mobile & Tablet drawer includes searchable 15-category Services selector with >=44px targets", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/");

		const menuBtn = page.getByRole("button", { name: "Open navigation menu" });
		const box = await menuBtn.boundingBox();
		expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
		expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);

		await menuBtn.click();
		const searchInput = page.getByLabel("Search event categories");
		await expect(searchInput).toBeVisible();

		await searchInput.fill("Weddings");
		await expect(
			page.getByRole("link", { name: "Weddings (Traditional & White)" }),
		).toBeVisible();
	});

	test("/admin responsive shell works on desktop and mobile with zero console errors", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/admin");
		await expect(
			page.getByRole("heading", { name: "Operational Dashboard" }),
		).toBeVisible();
		await page.screenshot({
			path: "tests/artifacts/phase-2/admin-desktop-1440.png",
		});

		await page.setViewportSize({ width: 390, height: 844 });
		await expect(
			page.getByRole("button", { name: "Open admin menu" }),
		).toBeVisible();
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1,
		);
		expect(overflow).toBe(false);
		await page.screenshot({
			path: "tests/artifacts/phase-2/admin-mobile-390.png",
		});

		expect(errors).toEqual([]);
	});

	test("Courses learning platform shell renders cleanly on mobile and desktop", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("http://127.0.0.1:4174/");
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await page.screenshot({
			path: "tests/artifacts/phase-2/courses-desktop-1440.png",
		});

		await page.setViewportSize({ width: 390, height: 844 });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1,
		);
		expect(overflow).toBe(false);
		await page.screenshot({
			path: "tests/artifacts/phase-2/courses-mobile-390.png",
		});

		expect(errors).toEqual([]);
	});

	test("Public subpages and pink scroll-parallax storytelling band render cleanly", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto("/");
		await page.locator("#what-nachee-does").scrollIntoViewIfNeeded();
		await page.evaluate(() => window.scrollBy(0, 260));
		await page.waitForTimeout(300);
		await page.screenshot({
			path: "tests/artifacts/phase-2/what-nachee-does-desktop-1440.png",
		});

		for (const route of ["/about", "/works", "/events", "/consult"]) {
			await page.goto(route);
			await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth > window.innerWidth + 1,
			);
			expect(overflow).toBe(false);
			await page.screenshot({
				path: `tests/artifacts/phase-2/subpage-${route.slice(1)}-1440.png`,
			});
		}

		expect(errors).toEqual([]);
	});
});
