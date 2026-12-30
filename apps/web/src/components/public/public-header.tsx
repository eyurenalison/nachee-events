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
} from "@nachee/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import {
	ArrowRight,
	ArrowUpRight,
	Calendar,
	ChevronDown,
	FolderKanban,
	Info,
	Menu,
	MessageCircle,
	Search,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getCoursesWebUrl } from "@/lib/api";
import { useUiStore } from "@/stores/ui-store";

const ROW_TWO_LINKS = [
	{ label: "Works", to: "/works" as const, external: false },
	{ label: "Gallery", to: "/gallery" as const, external: false },
	{ label: "Courses", to: "/courses" as const, external: true },
	{ label: "Events", to: "/events" as const, external: false },
	{ label: "About", to: "/about" as const, external: false },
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
	const coursesUrl = getCoursesWebUrl();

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
		<>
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
								className={`text-mono-meta inline-flex min-h-11 flex-1 cursor-pointer items-center justify-between gap-2 px-4 py-2 transition-colors ${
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
								{ROW_TWO_LINKS.map((item) =>
									item.external ? (
										<a
											key={item.label}
											href={coursesUrl}
											onClick={closeAllMenus}
											className="text-mono-meta inline-flex min-h-10 items-center px-3.5 py-2 text-ink transition-colors hover:bg-blush"
										>
											{item.label}
										</a>
									) : (
										<Link
											key={item.to}
											to={item.to}
											onClick={closeAllMenus}
											className="text-mono-meta inline-flex min-h-10 items-center px-3.5 py-2 text-ink transition-colors hover:bg-blush [&.active]:bg-purple-deep [&.active]:text-white"
										>
											{item.label}
										</Link>
									),
								)}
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
											Event Categories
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
							className="text-mono-meta inline-flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2 text-ink transition-colors hover:bg-editorial"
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

				{/* Native-App Slim 56px Translucent Mobile Top Bar (zero chunky boxes, no 15-category bar) */}
				<div
					className={`pointer-events-auto flex h-14 items-center justify-between gap-3 px-4 transition-colors duration-200 lg:hidden ${
						isHome && !scrolled
							? "bg-gradient-to-b from-black/55 to-transparent text-white"
							: "border-b border-border-subtle/80 bg-canvas/92 text-ink backdrop-blur-lg"
					}`}
				>
					<Link
						to="/"
						onClick={closeAllMenus}
						aria-label="Nachee Events Home"
						className="inline-flex min-h-11 items-center"
					>
						<BrandLogo
							variant={isHome && !scrolled ? "lockup-light" : "lockup-dark"}
							className="gap-1.5"
						/>
					</Link>

					<div className="flex items-center gap-2">
						<Link
							to="/consult"
							onClick={closeAllMenus}
							className="inline-flex h-9 items-center gap-1.5 rounded-full bg-purple-deep px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-purple-brand"
						>
							<span>Consult</span>
							<ArrowRight className="size-3.5" aria-hidden="true" />
						</Link>
						<button
							type="button"
							onClick={() => setMobileMenuOpen(true)}
							aria-label="Open navigation sheet"
							className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
								isHome && !scrolled
									? "border-white/25 bg-black/25 text-white backdrop-blur-md hover:bg-white/15"
									: "border-border-subtle bg-editorial/70 text-ink hover:border-ink"
							}`}
						>
							<Menu className="size-4" aria-hidden="true" />
						</button>
					</div>
				</div>
			</header>

			{/* Animated Draggable Bottom Sheet (Mobile More + Desktop Menu) */}
			<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
				<SheetContent
					side="bottom"
					className="max-h-[85svh] rounded-t-3xl border-t border-border-subtle bg-canvas p-0 text-ink"
				>
					<SheetHeader className="border-b border-border-subtle px-6 pb-4 pt-3 text-left">
						<SheetTitle className="font-heading text-lg font-bold text-ink">
							Explore Nachee Events
						</SheetTitle>
						<SheetDescription className="text-xs text-ink-muted">
							Events Management • Bespoke Baking • Courses
						</SheetDescription>
					</SheetHeader>

					<div className="max-h-[68svh] overflow-y-auto px-5 py-5 pb-safe">
						{/* Clean 2x2 Quick Navigation Grid */}
						<nav
							aria-label="Explore pages"
							className="grid grid-cols-2 gap-2.5"
						>
							{[
								{ label: "About", to: "/about" as const, icon: Info },
								{ label: "Works", to: "/works" as const, icon: FolderKanban },
								{
									label: "Consult",
									to: "/consult" as const,
									icon: MessageCircle,
								},
								{ label: "Events", to: "/events" as const, icon: Calendar },
							].map((item) => {
								const Icon = item.icon;
								return (
									<Link
										key={item.to}
										to={item.to}
										onClick={() => setMobileMenuOpen(false)}
										className="flex min-h-13 items-center gap-3 rounded-2xl border border-border-subtle bg-editorial/40 px-3.5 py-3 text-sm font-semibold text-ink transition-colors hover:border-purple-deep/40 hover:bg-blush/50"
									>
										<span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-canvas text-purple-deep shadow-xs">
											<Icon className="size-4" aria-hidden="true" />
										</span>
										<span className="truncate">{item.label}</span>
									</Link>
								);
							})}
						</nav>

						{/* Searchable Event Categories */}
						<div className="mt-6 space-y-3">
							<div className="flex items-center justify-between">
								<p className="text-mono-meta text-purple-brand">
									Event Categories
								</p>
								<Link
									to="/services"
									onClick={() => setMobileMenuOpen(false)}
									className="text-xs font-semibold text-purple-brand hover:underline"
								>
									View all →
								</Link>
							</div>
							<div className="relative">
								<Search
									className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
									aria-hidden="true"
								/>
								<Input
									value={mobileCategorySearch}
									onChange={(e) => setMobileCategorySearch(e.target.value)}
									placeholder="Search event categories..."
									aria-label="Search event categories"
									className="h-11 rounded-xl border-border-subtle bg-editorial/50 pl-10 text-sm"
								/>
							</div>

							<ul className="grid max-h-56 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
								{filteredCategories.map((category) => (
									<li key={category.id}>
										<Link
											to="/services/$categorySlug"
											params={{ categorySlug: category.slug }}
											onClick={() => setMobileMenuOpen(false)}
											className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-editorial hover:text-purple-deep"
										>
											<span className="truncate">{category.name}</span>
											<ArrowUpRight className="size-3.5 shrink-0 text-ink-muted" />
										</Link>
									</li>
								))}
								{filteredCategories.length === 0 && (
									<li className="col-span-full p-3 text-center text-sm text-ink-muted">
										No matching category found.
									</li>
								)}
							</ul>
						</div>
					</div>
				</SheetContent>
			</Sheet>
		</>
	);
}
