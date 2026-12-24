import { create } from "zustand";

interface PlayerPreferencesState {
	playbackRate: number;
	captionsEnabled: boolean;
	volume: number;
	setPlaybackRate: (rate: number) => void;
	setCaptionsEnabled: (enabled: boolean) => void;
	setVolume: (volume: number) => void;
}

/**
 * Local UI & player preferences only — never store auth tokens or server entitlements here.
 */
export const usePlayerPreferencesStore = create<PlayerPreferencesState>(
	(set) => ({
		playbackRate: 1,
		captionsEnabled: true,
		volume: 1,
		setPlaybackRate: (playbackRate) => set({ playbackRate }),
		setCaptionsEnabled: (captionsEnabled) => set({ captionsEnabled }),
		setVolume: (volume) => set({ volume }),
	}),
);
