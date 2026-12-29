import { expect, test } from "@playwright/test";

test.describe("Phase 4 — Public CMS, Works, Gallery, Consult & Admin Editors", () => {
	test("renders all 15 event service categories on /services", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/services");
		await expect(
			page.getByRole("heading", { name: /Event Management & Baking/i }).first(),
		).toBeVisible();

		const expectedCategories = [
			"Weddings (Traditional & White)",
			"Birthday Celebrations",
			"Corporate Events",
			"Church & Religious Events",
			"Conferences & Seminars",
			"Concerts & Festivals",
			"Bridal & Baby Showers",
			"Proposals & Engagements",
			"Anniversaries",
			"Graduation Parties",
			"Product Launches",
			"Award Ceremonies",
			"Private & Intimate Parties",
			"Cultural & Traditional Events",
			"Charity & Fundraising Events",
		];

		for (const name of expectedCategories) {
			await expect(
				page.getByText(name, { exact: false }).first(),
			).toBeVisible();
		}

		// Verify individual service category page has its own Hero visual, curated gallery & lightbox, and prefilled Consult CTA
		await page.goto("/services/weddings-traditional-and-white");
		await expect(
			page.getByRole("img", {
				name: /Weddings \(Traditional & White\) hero showcase/i,
			}),
		).toBeVisible();
		await expect(
			page.getByRole("heading", {
				name: /Weddings \(Traditional & White\) Highlights/i,
			}),
		).toBeVisible();
		await page
			.getByRole("button", {
				name: /Zoom Weddings \(Traditional & White\) — Showcase 01/i,
			})
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.getByRole("button", { name: /Close/i }).first().click();

		const consultHref = await page
			.getByRole("link", { name: /Enquire About Weddings/i })
			.getAttribute("href");
		expect(consultHref).toContain(
			"/consult?category=weddings-traditional-and-white",
		);

		expect(errors).toEqual([]);
	});

	test("navigates from /works to /works/detail/$slug and opens /gallery zoom lightbox", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto("/works");
		await expect(
			page.getByText("Sunlit Grand Wedding Reception").first(),
		).toBeVisible();

		await page
			.getByRole("link", { name: /Sunlit Grand Wedding Reception/i })
			.first()
			.click();
		await expect(page).toHaveURL(
			/\/works\/detail\/sunlit-grand-wedding-reception/,
		);
		await expect(
			page.getByRole("heading", { name: /Sunlit Grand Wedding Reception/i }),
		).toBeVisible();

		await page.goto("/gallery");
		await expect(
			page.getByRole("heading", { name: /Gallery/i }).first(),
		).toBeVisible();

		// Open lightbox on first gallery tile in the masonry wall (second section)
		await page.locator("section").nth(1).locator("button").first().click();
		await expect(page.getByRole("dialog")).toBeVisible();
		const zoomInBtn = page.getByRole("button", { name: /Zoom in/i });
		await expect(zoomInBtn).toBeVisible();
		await zoomInBtn.click();
		await page.getByRole("button", { name: /Close/i }).first().click();

		expect(errors).toEqual([]);
	});

	test("guest /consult submission saves and shows explicit WhatsApp handoff link without auto-sending", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		await page.goto(
			"/consult?category=weddings-traditional-and-white&ref=work:sunlit-grand-wedding-reception",
		);
		await page.getByLabel(/Full name/i).fill("Amaka Okafor");
		await page.getByLabel(/Email/i).fill("amaka@example.com");
		await page.getByLabel(/Phone|WhatsApp/i).fill("+2348012345678");
		await page
			.getByLabel(/Event details|Message/i)
			.fill("Planning a sunlit reception for 250 guests with bespoke cake.");

		await page.getByRole("button", { name: /Submit Consultation/i }).click();

		const waLink = page.getByRole("link", { name: /Continue on WhatsApp/i });
		await expect(waLink).toBeVisible();
		const href = await waLink.getAttribute("href");
		expect(href).toMatch(/^https:\/\/wa\.me\/234185238828\?text=/);
		expect(errors).toEqual([]);
	});

	test("renders Phase 4 Admin CMS, Navigation, Services, Works, FAQs/Legal, Enquiries, and Media 10 GiB quota editors", async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));

		// /admin/pages — intuitive non-technical website page & section editor
		await page.goto("/admin/pages");
		await expect(
			page.getByRole("heading", { name: /Edit Website Pages/i }),
		).toBeVisible();
		await page.getByRole("button", { name: /About/i }).first().click();
		await page.getByRole("button", { name: /Home/i }).first().click();
		await page
			.getByRole("button", { name: /^Preview /i })
			.first()
			.click();
		await page.getByRole("button", { name: /Save Draft/i }).click();
		await page
			.getByRole("button", { name: /Publish Live/i })
			.first()
			.click();

		// /admin/navigation
		await page.goto("/admin/navigation");
		await expect(
			page.getByRole("heading", {
				name: /Navigation, Brand & Contact Settings/i,
			}),
		).toBeVisible();

		// /admin/services (all 15 categories paginated + ellipsis "..." menu -> Hero & Media editor)
		await page.goto("/admin/services");
		await expect(
			page.getByRole("heading", { name: /Services & Event Categories/i }),
		).toBeVisible();
		await expect(page.getByText("15 / 15 Published")).toBeVisible();
		await expect(
			page.getByRole("navigation", { name: "Pagination" }),
		).toBeVisible();
		await page
			.getByRole("button", { name: /Actions for Weddings/i })
			.first()
			.click();
		await page.getByRole("menuitem", { name: /Edit Hero & Media/i }).click();
		await expect(page.getByText(/Editing Service Hero & Media/i)).toBeVisible();

		// /admin/works
		await page.goto("/admin/works");
		await expect(
			page.getByRole("heading", { name: /Works & Gallery Manager/i }),
		).toBeVisible();

		// /admin/faqs (FAQs + Legal tabs)
		await page.goto("/admin/faqs");
		await expect(
			page.getByRole("heading", { name: /FAQs & Legal Policies/i }),
		).toBeVisible();
		await page.getByRole("button", { name: /Legal \(3\)/i }).click();
		await expect(page.getByText("Privacy Policy").first()).toBeVisible();

		// /admin/enquiries
		await page.goto("/admin/enquiries");
		await expect(
			page.getByRole("heading", { name: /Enquiries & Follow-up/i }),
		).toBeVisible();

		// /admin/media (10 GiB R2 quota guard)
		await page.goto("/admin/media");
		await expect(
			page.getByRole("heading", { name: /Media Library & R2 Quota/i }),
		).toBeVisible();
		await expect(
			page.getByText(/R2 Standard Shared Cap \(10 GiB\)/i),
		).toBeVisible();

		expect(errors).toEqual([]);
	});
});
