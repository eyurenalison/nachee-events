import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
	plugins: [
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
		}),
		react(),
		tailwindcss(),
		VitePWA({
			registerType: "autoUpdate",
			includeAssets: [
				"favicon.ico",
				"apple-touch-icon.png",
				"favicon-32x32.png",
			],
			manifest: {
				name: "Nachee Events",
				short_name: "Nachee",
				description:
					"Event management, bespoke baking, portfolio works, special trainings, and cohort-based courses.",
				theme_color: "#3B1554",
				background_color: "#ffffff",
				display: "standalone",
				start_url: "/",
				icons: [
					{ src: "/icon-192.png", sizes: "192x192", type: "image/png" },
					{ src: "/icon-512.png", sizes: "512x512", type: "image/png" },
				],
			},
			workbox: {
				navigateFallbackDenylist: [/^\/api\//, /^\/admin/],
				runtimeCaching: [
					{
						urlPattern: ({ url }) => url.pathname.endsWith(".json"),
						handler: "NetworkFirst",
						options: {
							cacheName: "nachee-public-projections",
							expiration: {
								maxEntries: 50,
								maxAgeSeconds: 60 * 60,
							},
						},
					},
				],
			},
		}),
	],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
	},
	server: {
		port: 5173,
	},
});
