import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Default fast-loading ambient luxury celebration video (royalty-free Pexels CDN)
 * paired with our local instant-load poster `/images/hero-luxury-bright.jpg`.
 * Admin can replace this anytime from /admin/pages (Hero Banner -> Photo & Video)
 * by uploading a real Nachee Events highlight reel directly from their device.
 */
export const DEFAULT_HERO_VIDEO_URL =
	"https://videos.pexels.com/video-files/3191572/3191572-hd_1280_720_25fps.mp4";
export const DEFAULT_HERO_POSTER_URL = "/images/hero-luxury-bright.jpg";

interface HeroMediaState {
	videoUrl: string;
	posterUrl: string;
	videoFileName: string | null;
	setHeroVideo: (videoUrl: string, fileName?: string | null) => void;
	setHeroPoster: (posterUrl: string) => void;
	resetHeroMedia: () => void;
}

export const useHeroMediaStore = create<HeroMediaState>()(
	persist(
		(set) => ({
			videoUrl: DEFAULT_HERO_VIDEO_URL,
			posterUrl: DEFAULT_HERO_POSTER_URL,
			videoFileName: null,
			setHeroVideo: (videoUrl, fileName = null) =>
				set({ videoUrl, videoFileName: fileName }),
			setHeroPoster: (posterUrl) => set({ posterUrl }),
			resetHeroMedia: () =>
				set({
					videoUrl: DEFAULT_HERO_VIDEO_URL,
					posterUrl: DEFAULT_HERO_POSTER_URL,
					videoFileName: null,
				}),
		}),
		{
			name: "nachee-hero-media-v1",
		},
	),
);
