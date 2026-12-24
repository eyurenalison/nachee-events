import { describe, expect, it } from "vitest";
import { createCoursesQueryClient } from "@/lib/query-client";
import { usePlayerPreferencesStore } from "@/stores/player-preferences-store";

describe("Phase 2 Courses Shell Foundations", () => {
	it("disables automatic background polling on Courses QueryClient", () => {
		const qc = createCoursesQueryClient();
		expect(qc.getDefaultOptions().queries?.refetchInterval).toBe(false);
		expect(qc.getDefaultOptions().queries?.refetchOnWindowFocus).toBe(false);
	});

	it("updates local player preferences in Zustand", () => {
		usePlayerPreferencesStore.getState().setPlaybackRate(1.25);
		usePlayerPreferencesStore.getState().setCaptionsEnabled(false);
		expect(usePlayerPreferencesStore.getState().playbackRate).toBe(1.25);
		expect(usePlayerPreferencesStore.getState().captionsEnabled).toBe(false);
	});
});
