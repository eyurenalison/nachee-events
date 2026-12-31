import { BrandLogo, ScrollProgressBar, Toaster } from "@nachee/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRoute,
	Link,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	ArrowRight,
	Bell,
	BookOpen,
	Compass,
	Home,
	LogIn,
	LogOut,
	Search,
	User,
	X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type FormEvent, useEffect, useState } from "react";
import { createCoursesQueryClient } from "@/lib/query-client";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";

function CoursesRootLayout() {
	const [queryClient] = useState(() => createCoursesQueryClient());
	const { learner, hydrateSession, signOut } = useLearnerAuthStore();
	const navigate = useNavigate();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const searchStr = useRouterState({
		select: (state) => state.location.searchStr,
	});
	const prefersReduced = useReducedMotion();

	const urlQuery = new URLSearchParams(searchStr).get("q") ?? "";
	const [searchQuery, setSearchQuery] = useState(urlQuery);

	useEffect(() => {
		setSearchQuery(urlQuery);
	}, [urlQuery]);

	useEffect(() => {
		void hydrateSession();
	}, [hydrateSession]);

	function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const q = searchQuery.trim();
		void navigate({
			to: "/courses",
			search: q
				? ({ q } as Record<string, string>)
				: ({} as Record<string, string>),
		});
	}

	function handleClearSearch() {
		setSearchQuery("");
		if (pathname === "/courses") {
			void navigate({
				to: "/courses",
				search: {} as Record<string, string>,
			});
		}
	}

	const isLearnRoute = pathname.startsWith("/learn/");

	return (
		<QueryClientProvider client={queryClient}>
			<ScrollProgressBar />
			<div className="flex min-h-svh flex-col bg-[#f5f3f8] text-ink">
				{/* Single-Row Sticky Native-App Top Bar (hidden on fullscreen classroom) */}
				{!isLearnRoute && (
					<header className="sticky top-0 z-40 border-b border-white/10 bg-[#160b24]/95 text-white backdrop-blur-md pt-safe">
						<div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-16 lg:px-8">
							{/* Official Nachee Events Logo Lockup */}
							<Link
								to="/"
								aria-label="Nachee Events Courses Home"
								className="inline-flex min-h-11 shrink-0 items-center py-1"
							>
								<BrandLogo variant="lockup-light" />
							</Link>

							{/* Desktop Working Search Bar */}
							<search className="hidden max-w-md flex-1 md:block">
								<form onSubmit={handleSearchSubmit} className="relative">
									<Search
										className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/50"
										aria-hidden="true"
									/>
									<input
										type="search"
										value={searchQuery}
										onChange={(e) => {
											const next = e.target.value;
											setSearchQuery(next);
											if (pathname === "/courses") {
												void navigate({
													to: "/courses",
													replace: true,
													search: next.trim()
														? ({ q: next.trim() } as Record<string, string>)
														: ({} as Record<string, string>),
												});
											}
										}}
										placeholder="Search cohorts, courses, or topics..."
										aria-label="Search cohorts and courses"
										className="h-10 w-full rounded-full border border-white/15 bg-white/8 pl-11 pr-10 text-sm text-white placeholder:text-white/50 transition-colors focus:border-pink-brand/60 focus:bg-white/12 focus:outline-none"
									/>
									{searchQuery && (
										<button
											type="button"
											onClick={handleClearSearch}
											aria-label="Clear search"
											className="absolute right-3 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white/60 hover:bg-white/15 hover:text-white"
										>
											<X className="size-3.5" />
										</button>
									)}
								</form>
							</search>

							{/* Desktop Clean Navigation (No Main Site, No Redundant Create Account) */}
							<div className="hidden items-center gap-5 text-sm font-medium md:flex">
								<Link
									to="/courses"
									className={`inline-flex min-h-11 items-center transition-colors ${
										pathname.startsWith("/courses") ||
										pathname.startsWith("/cohorts")
											? "font-semibold text-pink-brand"
											: "text-white/80 hover:text-white"
									}`}
								>
									Cohorts
								</Link>

								{learner ? (
									<>
										<Link
											to="/dashboard"
											className={`inline-flex min-h-11 items-center transition-colors ${
												pathname.startsWith("/dashboard")
													? "font-semibold text-pink-brand"
													: "text-white/85 hover:text-white"
											}`}
										>
											My Learning
										</Link>
										<Link
											to="/notifications"
											aria-label="Notifications inbox"
											className={`inline-flex size-10 items-center justify-center rounded-full transition-colors ${
												pathname.startsWith("/notifications")
													? "bg-white/15 text-pink-brand"
													: "text-white/80 hover:bg-white/10 hover:text-white"
											}`}
										>
											<Bell className="size-4" />
										</Link>
										<Link
											to="/profile"
											className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/20"
										>
											<span className="flex size-6 items-center justify-center rounded-full bg-pink-brand text-[10px] font-bold text-[#160b24]">
												{learner.initials}
											</span>
											<span>{learner.name.split(" ")[0]}</span>
										</Link>
										<button
											type="button"
											onClick={async () => {
												await signOut();
												void navigate({ to: "/" });
											}}
											aria-label="Sign out"
											title="Sign out"
											className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
										>
											<LogOut className="size-4" />
										</button>
									</>
								) : (
									<Link
										to="/login"
										className="inline-flex min-h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
									>
										Log In
									</Link>
								)}
							</div>

							{/* Mobile Right Controls (Slim 56px Native Bar) */}
							<div className="flex items-center gap-1.5 md:hidden">
								{learner ? (
									<>
										<Link
											to="/notifications"
											aria-label="Notifications inbox"
											className="inline-flex size-10 items-center justify-center rounded-full text-white hover:bg-white/10"
										>
											<Bell className="size-4.5" aria-hidden="true" />
										</Link>
										<Link
											to="/profile"
											aria-label="Learner profile"
											className="inline-flex size-9 items-center justify-center rounded-full bg-pink-brand text-xs font-bold text-[#160b24]"
										>
											{learner.initials}
										</Link>
										<button
											type="button"
											onClick={async () => {
												await signOut();
												void navigate({ to: "/" });
											}}
											aria-label="Sign out"
											className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
										>
											<LogOut className="size-4" aria-hidden="true" />
										</button>
									</>
								) : (
									<>
										<Link
											to="/courses"
											aria-label="Search cohorts"
											className="inline-flex size-10 items-center justify-center rounded-full text-white/85 hover:bg-white/10 hover:text-white"
										>
											<Search className="size-4.5" aria-hidden="true" />
										</Link>
										<Link
											to="/login"
											className="inline-flex min-h-9 items-center rounded-full bg-white px-4 text-xs font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
										>
											Log In
										</Link>
									</>
								)}
							</div>
						</div>
					</header>
				)}

				<main className={`flex-1 ${isLearnRoute ? "" : "pb-20 md:pb-0"}`}>
					<motion.div
						key={pathname}
						initial={prefersReduced ? false : { opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
					>
						<Outlet />
					</motion.div>
				</main>

				{/* Native-App Sticky Mobile Bottom Tab Bar (md:hidden) */}
				{!isLearnRoute && (
					<nav
						aria-label="Mobile app navigation"
						className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-canvas/95 px-2 pt-1.5 backdrop-blur-lg pb-safe md:hidden"
					>
						<div
							className={`mx-auto grid max-w-md gap-1 ${
								learner ? "grid-cols-4" : "grid-cols-3"
							}`}
						>
							{(learner
								? ([
										{
											to: "/dashboard",
											label: "My Learning",
											icon: BookOpen,
											match: "/dashboard",
										},
										{
											to: "/courses",
											label: "Cohorts",
											icon: Compass,
											match: "/courses",
										},
										{
											to: "/notifications",
											label: "Inbox",
											icon: Bell,
											match: "/notifications",
										},
										{
											to: "/profile",
											label: "Profile",
											icon: User,
											match: "/profile",
										},
									] as const)
								: ([
										{ to: "/", label: "Home", icon: Home, match: "/" },
										{
											to: "/courses",
											label: "Cohorts",
											icon: Compass,
											match: "/courses",
										},
										{
											to: "/login",
											label: "Log In",
											icon: LogIn,
											match: "/login",
										},
									] as const)
							).map((item) => {
								const Icon = item.icon;
								const active =
									item.match === "/"
										? pathname === "/"
										: item.match === "/courses"
											? pathname.startsWith("/courses") ||
												pathname.startsWith("/cohorts")
											: pathname.startsWith(item.match);
								return (
									<Link
										key={item.to}
										to={item.to}
										className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-colors ${
											active
												? "bg-[#f3eff8] text-purple-deep"
												: "text-ink-muted hover:text-ink"
										}`}
									>
										<Icon className="size-5" aria-hidden="true" />
										<span>{item.label}</span>
									</Link>
								);
							})}
						</div>
					</nav>
				)}

				{/* Desktop Structured Footer (hidden on mobile and classroom) */}
				{!isLearnRoute && (
					<footer className="hidden bg-[#160b24] text-white md:block">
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
												All Cohorts
											</Link>
										</li>
										<li>
											<Link
												to="/"
												className="inline-flex min-h-10 items-center hover:text-pink-brand"
											>
												Featured Cohorts
											</Link>
										</li>
									</ul>
								</div>

								<div className="space-y-3">
									<p className="font-heading text-sm font-semibold text-white">
										Learner Access
									</p>
									<ul className="space-y-2 text-sm text-white/65">
										{learner ? (
											<>
												<li>
													<Link
														to="/dashboard"
														className="inline-flex min-h-10 items-center hover:text-pink-brand"
													>
														My Learning
													</Link>
												</li>
												<li>
													<Link
														to="/profile"
														className="inline-flex min-h-10 items-center hover:text-pink-brand"
													>
														My Profile
													</Link>
												</li>
											</>
										) : (
											<>
												<li>
													<Link
														to="/login"
														className="inline-flex min-h-10 items-center hover:text-pink-brand"
													>
														Learner Log In
													</Link>
												</li>
												<li>
													<Link
														to="/courses"
														className="inline-flex min-h-10 items-center hover:text-pink-brand"
													>
														Explore Cohorts
													</Link>
												</li>
											</>
										)}
									</ul>
								</div>

								<div className="space-y-3">
									<p className="font-heading text-sm font-semibold text-white">
										Standards
									</p>
									<ul className="space-y-2 text-sm text-white/65">
										<li className="py-1.5">Pinned Immutable Curricula</li>
										<li className="py-1.5">Private 720p HD Streaming</li>
										<li className="py-1.5">Verified PDF Certificates</li>
									</ul>
								</div>

								<div className="space-y-3">
									<p className="font-heading text-sm font-semibold text-white">
										{learner ? "Continue Learning" : "Ready to join a cohort?"}
									</p>
									<p className="text-sm text-white/65">
										{learner
											? `Signed in as ${learner.name}. Pick up right where you left off in your enrolled cohorts.`
											: "Browse our upcoming cohorts, watch free preview lessons, and enroll in minutes."}
									</p>
									<Link
										to={learner ? "/dashboard" : "/courses"}
										className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#160b24] transition-colors hover:bg-pink-brand"
									>
										<span>
											{learner ? "Go to My Learning" : "Explore Cohorts"}
										</span>
										<ArrowRight className="size-4" />
									</Link>
								</div>
							</div>

							<div className="mt-14 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row">
								<p>
									© {new Date().getFullYear()} Nachee Events. All rights
									reserved.
								</p>
								<p>Cohort-Based Learning • Events Management &amp; Baking</p>
							</div>
						</div>
					</footer>
				)}
			</div>
			<Toaster />
		</QueryClientProvider>
	);
}

export const Route = createRootRoute({
	component: CoursesRootLayout,
});
