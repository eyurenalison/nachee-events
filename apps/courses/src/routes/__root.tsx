import {
	BrandLogo,
	ScrollProgressBar,
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
	Toaster,
} from "@nachee/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRoute,
	Link,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { ArrowRight, Menu, Search, User } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { createCoursesQueryClient } from "@/lib/query-client";

function CoursesRootLayout() {
	const [queryClient] = useState(() => createCoursesQueryClient());
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const prefersReduced = useReducedMotion();

	return (
		<QueryClientProvider client={queryClient}>
			<ScrollProgressBar />
			<div className="flex min-h-svh flex-col bg-[#f5f3f8] text-ink">
				{/* Single-Row Sticky Deep Plum-Obsidian Header */}
				<header className="sticky top-0 z-40 border-b border-white/10 bg-[#160b24]/95 text-white backdrop-blur-md pt-safe">
					<div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
						{/* Mobile Left Hamburger */}
						<div className="flex items-center md:hidden">
							<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
								<SheetTrigger asChild>
									<button
										type="button"
										aria-label="Open academy menu"
										className="inline-flex size-11 items-center justify-center rounded-full text-white hover:bg-white/10 cursor-pointer"
									>
										<Menu className="size-5" aria-hidden="true" />
									</button>
								</SheetTrigger>
								<SheetContent
									side="left"
									className="w-full max-w-sm rounded-r-3xl bg-canvas p-0 text-ink"
								>
									<SheetHeader className="border-b border-border-subtle px-6 py-5 text-left">
										<SheetTitle className="flex items-center">
											<BrandLogo variant="dark" className="h-20" />
										</SheetTitle>
										<SheetDescription className="text-xs text-ink-muted">
											Cohort-based courses by Nachee Events
										</SheetDescription>
									</SheetHeader>

									<div className="flex-1 overflow-y-auto px-5 py-5 pb-safe">
										<nav className="space-y-1">
											<Link
												to="/"
												onClick={() => setMobileMenuOpen(false)}
												className="flex min-h-12 items-center rounded-xl px-3 font-heading text-lg font-semibold text-ink hover:bg-blush"
											>
												Home
											</Link>
											<Link
												to="/courses"
												onClick={() => setMobileMenuOpen(false)}
												className="flex min-h-12 items-center rounded-xl px-3 font-heading text-lg font-semibold text-ink hover:bg-blush"
											>
												All Courses
											</Link>
											<Link
												to="/login"
												onClick={() => setMobileMenuOpen(false)}
												className="flex min-h-12 items-center rounded-xl px-3 font-heading text-lg font-semibold text-ink hover:bg-blush"
											>
												Log In
											</Link>
											<Link
												to="/register"
												onClick={() => setMobileMenuOpen(false)}
												className="flex min-h-12 items-center rounded-xl px-3 font-heading text-lg font-semibold text-purple-brand hover:bg-blush"
											>
												Create Learner Account
											</Link>
										</nav>
									</div>
								</SheetContent>
							</Sheet>
						</div>

						{/* Official Nachee Events Logo Lockup */}
						<Link
							to="/"
							aria-label="Nachee Events Courses Home"
							className="inline-flex min-h-12 shrink-0 items-center py-1"
						>
							<BrandLogo variant="lockup-light" />
						</Link>

						{/* Desktop Rounded Dark Search Pill */}
						<search className="relative hidden max-w-md flex-1 md:block">
							<Search
								className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/50"
								aria-hidden="true"
							/>
							<input
								type="search"
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								placeholder="What do you want to learn?"
								aria-label="Search courses and cohorts"
								className="h-10 w-full rounded-full border border-white/15 bg-white/8 pl-11 pr-4 text-sm text-white placeholder:text-white/50 transition-colors focus:border-pink-brand/60 focus:bg-white/12 focus:outline-none"
							/>
						</search>

						{/* Desktop Clean Text Links (Restrained Maven Auth Treatment) */}
						<div className="hidden items-center gap-6 text-sm font-medium md:flex">
							<Link
								to="/courses"
								className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
							>
								Browse Cohorts
							</Link>
							<Link
								to="/register"
								className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
							>
								Create Account
							</Link>
							<Link
								to="/login"
								className="inline-flex min-h-11 items-center font-semibold text-white transition-colors hover:text-pink-brand"
							>
								Log In
							</Link>
						</div>

						{/* Mobile Right Icons */}
						<div className="flex items-center gap-1 md:hidden">
							<Link
								to="/courses"
								aria-label="Browse courses"
								className="inline-flex size-11 items-center justify-center rounded-full text-white hover:bg-white/10"
							>
								<Search className="size-5" aria-hidden="true" />
							</Link>
							<Link
								to="/login"
								aria-label="Learner sign in"
								className="inline-flex size-11 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10"
							>
								<User className="size-4" aria-hidden="true" />
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1">
					<motion.div
						key={pathname}
						initial={prefersReduced ? false : { opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
					>
						<Outlet />
					</motion.div>
				</main>

				{/* Deep Plum-Obsidian Structured Footer (Maven 4-Column Rhythm) */}
				<footer className="bg-[#160b24] text-white">
					<div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
						<div className="mb-12 flex items-center">
							<BrandLogo variant="light" className="h-24 sm:h-28" />
						</div>

						<div className="grid gap-10 md:grid-cols-4">
							<div className="space-y-3">
								<p className="font-heading text-sm font-semibold text-white">
									Learn
								</p>
								<ul className="space-y-2 text-sm text-white/65">
									<li>
										<Link
											to="/courses"
											className="inline-flex min-h-10 items-center hover:text-pink-brand"
										>
											All Cohort Courses
										</Link>
									</li>
									<li>
										<Link
											to="/"
											hash="starting-soon"
											className="inline-flex min-h-10 items-center hover:text-pink-brand"
										>
											Cohorts Starting Soon
										</Link>
									</li>
								</ul>
							</div>

							<div className="space-y-3">
								<p className="font-heading text-sm font-semibold text-white">
									Learner Access
								</p>
								<ul className="space-y-2 text-sm text-white/65">
									<li>
										<Link
											to="/login"
											className="inline-flex min-h-10 items-center hover:text-pink-brand"
										>
											Learner Sign In
										</Link>
									</li>
									<li>
										<Link
											to="/register"
											className="inline-flex min-h-10 items-center hover:text-pink-brand"
										>
											Create Verified Account
										</Link>
									</li>
								</ul>
							</div>

							<div className="space-y-3">
								<p className="font-heading text-sm font-semibold text-white">
									Standards
								</p>
								<ul className="space-y-2 text-sm text-white/65">
									<li className="py-1.5">Pinned Immutable Curricula</li>
									<li className="py-1.5">Private HD Lesson Streaming</li>
									<li className="py-1.5">Verified PDF Certificates</li>
								</ul>
							</div>

							<div className="space-y-3">
								<p className="font-heading text-sm font-semibold text-white">
									Ready to join a cohort?
								</p>
								<p className="text-sm text-white/65">
									Create a verified learner account to enroll in upcoming Nachee
									Events cohorts.
								</p>
								<Link
									to="/register"
									className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
								>
									<span>Create Account</span>
									<ArrowRight className="size-4" />
								</Link>
							</div>
						</div>

						<div className="mt-14 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row">
							<p>
								© {new Date().getFullYear()} Nachee Events. All rights reserved.
							</p>
							<p>Cohort-Based Learning • Events Management &amp; Baking</p>
						</div>
					</div>
				</footer>
			</div>
			<Toaster />
		</QueryClientProvider>
	);
}

export const Route = createRootRoute({
	component: CoursesRootLayout,
});
