import {
	BrandLogo,
	Button,
	EVENT_SERVICE_CATEGORIES,
	Input,
	SERVICE_CATEGORY_GROUPS,
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@nachee/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import {
	ArrowRight,
	ArrowUpRight,
	Camera,
	ChevronDown,
	Menu,
	Search,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useUiStore } from "@/stores/ui-store";

const ROW_TWO_LINKS = [
	{ label: "Works", to: "/works" },
	{ label: "Gallery", to: "/gallery" },
	{ label: "Courses", to: "/courses" },
	{ label: "Events", to: "/events" },
	{ label: "About", to: "/about" },
] as const;

export function PublicHeader() {
	const {
		megaMenuOpen,
		setMegaMenuOpen,
		toggleMegaMenu,
		mobileMenuOpen,
		setMobileMenuOpen,
		mobileCategorySearch,
		setMobileCategorySearch,
		closeAllMenus,
	} = useUiStore();

	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const isHome = pathname === "/";
	const [scrolled, setScrolled] = useState(false);
	const megaMenuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 56);
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	useEffect(() => {
		if (!megaMenuOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setMegaMenuOpen(false);
			}
		};
		const onPointerDown = (event: MouseEvent) => {
			if (
				megaMenuRef.current &&
				!megaMenuRef.current.contains(event.target as Node)
			) {
				setMegaMenuOpen(false);
			}
		};
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("mousedown", onPointerDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("mousedown", onPointerDown);
		};
	}, [megaMenuOpen, setMegaMenuOpen]);

	const filteredCategories = useMemo(() => {
		const q = mobileCategorySearch.trim().toLowerCase();
		if (!q) return EVENT_SERVICE_CATEGORIES;
		return EVENT_SERVICE_CATEGORIES.filter(
			(cat) =>
				cat.name.toLowerCase().includes(q) ||
				cat.group.toLowerCase().includes(q),
		);
	}, [mobileCategorySearch]);

	return (
		<header
			className={`${
				isHome ? "fixed inset-x-0 top-0" : "sticky top-0"
			} z-40 pointer-events-none pt-safe`}
		>
			{/* Desktop Architectural 1px-Bordered Grid Header (Morphs on Scroll) */}
			<div className="mx-auto hidden max-w-[1440px] items-start justify-between px-4 pt-3 lg:flex lg:px-6">
				{/* Left Architectural Block */}
				<div
					ref={megaMenuRef}
					className="pointer-events-auto border border-ink bg-canvas shadow-sm"
				>
					{/* Row 1: Wordmark (morphs to compact [N] monogram on scroll) + Services 15-Category Picker */}
					<div className="flex items-stretch divide-x divide-ink">
						<Link
							to="/"
							onClick={closeAllMenus}
							className="inline-flex min-h-14 items-center justify-center px-4 py-2 transition-colors hover:bg-editorial"
							aria-label="Nachee Events Home"
						>
							{scrolled ? (
								<BrandLogo variant="mark-dark" className="h-9" />
							) : (
								<BrandLogo variant="lockup-dark" />
							)}
						</Link>

						<button
							type="button"
							aria-expanded={megaMenuOpen}
							aria-controls="services-mega-menu"
							onClick={toggleMegaMenu}
							className={`text-mono-meta inline-flex min-h-11 flex-1 items-center justify-between gap-2 px-4 py-2 transition-colors cursor-pointer ${
								megaMenuOpen
									? "bg-purple-deep text-white"
									: "bg-canvas text-ink hover:bg-blush"
							}`}
						>
							<span>Services</span>
							<ChevronDown
								className={`size-3.5 transition-transform duration-200 ${
									megaMenuOpen ? "rotate-180" : ""
								}`}
								aria-hidden="true"
							/>
						</button>
					</div>

					{/* Row 2: Secondary Navigation Cells (hides smoothly on scroll) */}
					{!scrolled && (
						<nav
							aria-label="Primary navigation"
							className="flex items-stretch divide-x divide-ink border-t border-ink"
						>
							{ROW_TWO_LINKS.map((item) => (
								<Link
									key={item.to}
									to={item.to}
									onClick={closeAllMenus}
									className="text-mono-meta inline-flex min-h-10 items-center px-3.5 py-2 text-ink transition-colors hover:bg-blush [&.active]:bg-purple-deep [&.active]:text-white"
								>
									{item.label}
								</Link>
							))}
						</nav>
					)}

					{/* 15-Category Architectural Mega Menu */}
					{megaMenuOpen && (
						<section
							id="services-mega-menu"
							aria-label="Event service categories"
							className="fixed inset-x-6 top-28 z-50 mx-auto max-w-6xl border border-ink bg-canvas p-7 shadow-2xl"
						>
							<div className="mb-5 flex items-center justify-between gap-4 border-b border-border-subtle pb-4">
								<div>
									<p className="text-mono-meta text-purple-brand">
										All 15 Event Categories
									</p>
									<p className="mt-1 text-sm text-ink-muted">
										Event management and bespoke baking across every occasion
									</p>
								</div>
								<Button
									asChild
									variant="outline"
									size="sm"
									onClick={() => setMegaMenuOpen(false)}
								>
									<Link to="/services">
										View all services
										<ArrowUpRight className="size-4" />
									</Link>
								</Button>
							</div>

							<div className="grid gap-6 md:grid-cols-3">
								{SERVICE_CATEGORY_GROUPS.map((group) => (
									<div key={group} className="space-y-2">
										<p className="text-mono-meta border-b border-border-subtle pb-2 text-ink-muted">
											{group}
										</p>
										<ul className="space-y-0.5">
											{EVENT_SERVICE_CATEGORIES.filter(
												(c) => c.group === group,
											).map((category) => (
												<li key={category.id}>
													<Link
														to="/services/$categorySlug"
														params={{ categorySlug: category.slug }}
														onClick={() => setMegaMenuOpen(false)}
														className="flex min-h-11 items-center justify-between px-2 py-2 text-sm font-semibold text-ink transition-colors hover:bg-blush hover:text-purple-deep"
													>
														<span>{category.name}</span>
														<ArrowUpRight className="size-3.5 shrink-0 text-ink-muted" />
													</Link>
												</li>
											))}
										</ul>
									</div>
								))}
							</div>

							<div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
								<p className="text-sm font-semibold text-ink">
									Planning an upcoming celebration or corporate production?
								</p>
								<Button
									asChild
									size="sm"
									variant="deep"
									onClick={() => setMegaMenuOpen(false)}
								>
									<Link to="/consult">
										Book a Consultation
										<ArrowRight className="size-4" />
									</Link>
								</Button>
							</div>
						</section>
					)}
				</div>

				{/* Right Architectural Block: [MENU =] | [CONSULT ->] */}
				<div className="pointer-events-auto flex items-stretch divide-x divide-ink border border-ink bg-canvas shadow-sm">
					<button
						type="button"
						onClick={() => setMobileMenuOpen(true)}
						aria-label="Open studio menu"
						className="text-mono-meta inline-flex min-h-11 items-center gap-2 px-4 py-2 text-ink transition-colors hover:bg-editorial cursor-pointer"
					>
						<span>Menu</span>
						<Menu className="size-4" aria-hidden="true" />
					</button>
					<Link
						to="/consult"
						onClick={closeAllMenus}
						className="text-mono-meta inline-flex min-h-11 items-center gap-2 bg-purple-deep px-5 py-2 text-white transition-colors hover:bg-ink"
					>
						<span>Consult</span>
						<ArrowRight className="size-3.5" aria-hidden="true" />
					</Link>
				</div>
			</div>

			{/* Mobile & Tablet Architectural 2-Row Grid Header (<= 1024px) */}
			<div className="pointer-events-auto mx-3 mt-2.5 border border-ink bg-canvas shadow-sm lg:hidden">
				<div className="grid grid-cols-3 divide-x divide-ink">
					<Link
						to="/"
						onClick={closeAllMenus}
						aria-label="Nachee Events Home"
						className="inline-flex min-h-12 items-center justify-center px-2 py-1.5"
					>
						<BrandLogo variant="lockup-dark" className="gap-1.5" />
					</Link>

					<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
						<SheetTrigger asChild>
							<button
								type="button"
								aria-label="Open navigation menu"
								className="text-mono-meta inline-flex min-h-11 items-center justify-center gap-1.5 px-2 text-ink hover:bg-editorial cursor-pointer"
							>
								<span>Menu</span>
								<Menu className="size-4" aria-hidden="true" />
							</button>
						</SheetTrigger>

						{/* Matte Charcoal Slide-Out Drawer (The Drake pattern, shared by desktop & mobile) */}
						<SheetContent
							side="right"
							className="w-full max-w-md border-l border-white/15 bg-stage p-0 text-white"
						>
							<SheetHeader className="border-b border-white/15 px-6 py-6 text-left">
								<SheetTitle className="flex items-center">
									<BrandLogo variant="light" className="h-20" />
								</SheetTitle>
								<SheetDescription className="text-mono-meta text-white/60">
									Events Management • Bespoke Baking • Courses
								</SheetDescription>
							</SheetHeader>

							<div className="flex-1 overflow-y-auto px-6 py-5 pb-safe">
								<nav
									aria-label="Mobile navigation"
									className="divide-y divide-white/15 border-b border-white/15"
								>
									{[
										{ label: "Home", to: "/" as const },
										{ label: "Services", to: "/services" as const },
										{ label: "Works Portfolio", to: "/works" as const },
										{ label: "Gallery", to: "/gallery" as const },
										{ label: "Special Events", to: "/events" as const },
										{ label: "Courses Academy", to: "/courses" as const },
										{ label: "About Nachee", to: "/about" as const },
									].map((item) => (
										<Link
											key={item.to}
											to={item.to}
											onClick={() => setMobileMenuOpen(false)}
											className="flex min-h-13 items-center justify-between py-2 font-display text-2xl font-bold tracking-tight text-white transition-colors hover:text-pink-brand"
										>
											<span>{item.label}</span>
											<ArrowUpRight className="size-5 text-white/40" />
										</Link>
									))}
								</nav>

								{/* Searchable 15 Event Categories */}
								<div className="mt-6 space-y-3">
									<p className="text-mono-meta text-pink-brand">
										15 Event Categories ({filteredCategories.length}/15)
									</p>
									<div className="relative">
										<Search
											className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/50"
											aria-hidden="true"
										/>
										<Input
											value={mobileCategorySearch}
											onChange={(e) => setMobileCategorySearch(e.target.value)}
											placeholder="Search 15 event categories..."
											aria-label="Search event categories"
											className="border-white/20 bg-white/5 pl-10 text-white placeholder:text-white/45"
										/>
									</div>

									<ul className="grid max-h-56 gap-0.5 overflow-y-auto pr-1">
										{filteredCategories.map((category) => (
											<li key={category.id}>
												<Link
													to="/services/$categorySlug"
													params={{ categorySlug: category.slug }}
													onClick={() => setMobileMenuOpen(false)}
													className="flex min-h-11 items-center justify-between px-2.5 py-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-pink-brand"
												>
													<span>{category.name}</span>
													<ArrowUpRight className="size-3.5 shrink-0 text-white/40" />
												</Link>
											</li>
										))}
										{filteredCategories.length === 0 && (
											<li className="p-3 text-center text-sm text-white/60">
												No matching category found.
											</li>
										)}
									</ul>
								</div>

								<div className="mt-6 grid grid-cols-2 divide-x divide-white/15 border border-white/15">
									<Link
										to="/consult"
										onClick={() => setMobileMenuOpen(false)}
										className="text-mono-meta inline-flex min-h-11 items-center justify-center gap-1.5 bg-pink-brand px-3 text-ink hover:bg-pink-soft"
									>
										<span>Consult</span>
										<ArrowRight className="size-3.5" />
									</Link>
									<a
										href="https://www.instagram.com/nachee_events/"
										target="_blank"
										rel="noreferrer"
										className="text-mono-meta inline-flex min-h-11 items-center justify-center gap-1.5 px-3 text-white hover:bg-white/10"
									>
										<Camera className="size-3.5" />
										<span>Instagram</span>
									</a>
								</div>
							</div>
						</SheetContent>
					</Sheet>

					<Link
						to="/consult"
						onClick={closeAllMenus}
						className="text-mono-meta inline-flex min-h-11 items-center justify-center gap-1 bg-purple-deep px-2 text-white"
					>
						<span>Consult</span>
						<ArrowRight className="size-3.5" aria-hidden="true" />
					</Link>
				</div>

				{/* Row 2 on Mobile: Compact Category Quick-Access Bar (collapses on scroll) */}
				{!scrolled && (
					<button
						type="button"
						onClick={() => setMobileMenuOpen(true)}
						className="text-mono-meta flex min-h-10 w-full items-center justify-between border-t border-ink px-3.5 text-ink hover:bg-blush cursor-pointer"
					>
						<span>Pick an Event Category (15)</span>
						<ChevronDown className="size-3.5" aria-hidden="true" />
					</button>
				)}
			</div>
		</header>
	);
}
