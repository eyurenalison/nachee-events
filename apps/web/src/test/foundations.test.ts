import { EVENT_SERVICE_CATEGORIES } from "@nachee/ui";
import { describe, expect, it } from "vitest";
import { createAppQueryClient } from "@/lib/query-client";
import { useUiStore } from "@/stores/ui-store";

describe("Phase 2 Public Shell Foundations", () => {
	it("contains all 15 exact owner-supplied event service categories", () => {
		expect(EVENT_SERVICE_CATEGORIES).toHaveLength(15);
		const names = EVENT_SERVICE_CATEGORIES.map((c) => c.name);
		expect(names).toContain("Weddings (Traditional & White)");
		expect(names).toContain("Charity & Fundraising Events");
		const slugs = new Set(EVENT_SERVICE_CATEGORIES.map((c) => c.slug));
		expect(slugs.size).toBe(15);
	});

	it("configures QueryClient with zero automatic background polling", () => {
		const qc = createAppQueryClient();
		const defaults = qc.getDefaultOptions().queries;
		expect(defaults?.refetchInterval).toBe(false);
		expect(defaults?.refetchOnWindowFocus).toBe(false);
	});

	it("manages transient menu state in Zustand without server data", () => {
		useUiStore.getState().closeAllMenus();
		expect(useUiStore.getState().megaMenuOpen).toBe(false);
		useUiStore.getState().toggleMegaMenu();
		expect(useUiStore.getState().megaMenuOpen).toBe(true);
		useUiStore.getState().closeAllMenus();
		expect(useUiStore.getState().megaMenuOpen).toBe(false);
	});
});
