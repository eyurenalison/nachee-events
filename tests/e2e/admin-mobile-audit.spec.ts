import { expect, test } from "@playwright/test";

const ADMIN_ROUTES = [
	"/admin",
	"/admin/pages",
	"/admin/navigation",
	"/admin/services",
	"/admin/works",
	"/admin/faqs",
	"/admin/media",
	"/admin/events",
	"/admin/enquiries",
	"/admin/bookings",
	"/admin/courses",
	"/admin/enrollments",
	"/admin/payments",
	"/admin/notifications",
	"/admin/system",
] as const;

test.describe("Admin Mobile-First Responsive Audit (375x812)", () => {
	test("every admin route has zero horizontal overflow and bottom nav fits inside 375px viewport", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 812 });
		const failures: string[] = [];

		for (const route of ADMIN_ROUTES) {
			await page.goto(route);
			await page.waitForLoadState("networkidle");

			const metrics = await page.evaluate(() => {
				const docScroll = document.documentElement.scrollWidth;
				const docClient = document.documentElement.clientWidth;
				const nav = document.querySelector(
					'nav[aria-label="Mobile admin navigation"]',
				);
				const navRect = nav ? nav.getBoundingClientRect() : null;

				// Identify widest offending elements if overflowing
				const offenders: string[] = [];
				if (docScroll > docClient) {
					for (const el of Array.from(document.querySelectorAll("*"))) {
						const r = el.getBoundingClientRect();
						if (r.right > docClient + 1) {
							const tag = el.tagName.toLowerCase();
							const cls =
								typeof el.className === "string"
									? el.className.slice(0, 60)
									: "";
							offenders.push(
								`${tag}(${Math.round(r.width)}px, right=${Math.round(r.right)}) .${cls}`,
							);
							if (offenders.length >= 5) break;
						}
					}
				}
				return {
					docScroll,
					docClient,
					navRight: navRect ? Math.round(navRect.right) : 0,
					navWidth: navRect ? Math.round(navRect.width) : 0,
					offenders,
				};
			});

			if (
				metrics.docScroll > metrics.docClient ||
				metrics.navRight > metrics.docClient + 1
			) {
				failures.push(
					`${route}: scroll=${metrics.docScroll}/${metrics.docClient}, nav=${metrics.navWidth} (right=${metrics.navRight}) -> ${metrics.offenders.join(" | ")}`,
				);
			}
		}

		expect(failures, failures.join("\n")).toEqual([]);
	});
});
