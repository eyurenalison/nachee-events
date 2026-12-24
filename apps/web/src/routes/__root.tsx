import { ScrollProgressBar, Toaster } from "@nachee/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRoute,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { MobileBottomNav } from "@/components/public/mobile-bottom-nav";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { createAppQueryClient } from "@/lib/query-client";

function RootLayout() {
	const [queryClient] = useState(() => createAppQueryClient());
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const isAdminRoute = pathname.startsWith("/admin");
	const prefersReduced = useReducedMotion();

	return (
		<QueryClientProvider client={queryClient}>
			{isAdminRoute ? (
				<Outlet />
			) : (
				<div className="flex min-h-svh flex-col bg-canvas text-ink">
					<a
						href="#main-content"
						className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-purple-deep focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
					>
						Skip to main content
					</a>
					<ScrollProgressBar />
					<PublicHeader />
					<main id="main-content" className="flex-1">
						<motion.div
							key={pathname}
							initial={prefersReduced ? false : { opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
						>
							<Outlet />
						</motion.div>
					</main>
					<PublicFooter />
					<MobileBottomNav />
				</div>
			)}
			<Toaster />
		</QueryClientProvider>
	);
}

export const Route = createRootRoute({
	component: RootLayout,
});
