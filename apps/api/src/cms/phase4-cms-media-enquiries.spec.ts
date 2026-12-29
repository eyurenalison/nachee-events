import { describe, expect, it } from "vitest";
import { buildWhatsAppHandoffUrl } from "../enquiries/enquiries.controller.js";
import {
	evaluateR2Quota,
	R2_FREE_CAP_BYTES,
} from "../media/media.controller.js";

describe("Phase 4 — Enquiries WhatsApp Handoff & R2 10GB Quota Admission", () => {
	it("builds an explicit prefilled click-to-WhatsApp handoff URL with approved context", () => {
		const url = buildWhatsAppHandoffUrl({
			contactPhone: "+234185238828",
			categoryName: "Weddings (Traditional & White)",
			fullName: "Ada Lovelace",
			eventDateText: "December 2026",
			contextSlug: "sunlit-grand-wedding-reception",
		});

		expect(url.startsWith("https://wa.me/234185238828?text=")).toBe(true);
		const decoded = decodeURIComponent(url.split("?text=")[1] ?? "");
		expect(decoded).toContain("Ada Lovelace");
		expect(decoded).toContain("Weddings (Traditional & White)");
		expect(decoded).toContain("December 2026");
		expect(decoded).toContain("sunlit-grand-wedding-reception");
	});

	it("enforces the 10 GiB R2 shared free-allowance cap with 70% and 85% alert levels", () => {
		const ok = evaluateR2Quota(1 * 1024 ** 3, 10 * 1024 ** 2);
		expect(ok.alertLevel).toBe("ok");
		expect(ok.uploadsAllowed).toBe(true);

		const warn = evaluateR2Quota(7.2 * 1024 ** 3, 0);
		expect(warn.alertLevel).toBe("warning_70");
		expect(warn.uploadsAllowed).toBe(true);

		const crit = evaluateR2Quota(8.8 * 1024 ** 3, 0);
		expect(crit.alertLevel).toBe("critical_85");
		expect(crit.uploadsAllowed).toBe(true);

		const blocked = evaluateR2Quota(R2_FREE_CAP_BYTES - 1024, 2048);
		expect(blocked.alertLevel).toBe("cap_reached");
		expect(blocked.uploadsAllowed).toBe(false);
	});
});
