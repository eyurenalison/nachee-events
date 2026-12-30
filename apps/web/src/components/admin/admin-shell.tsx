import {
	BrandLogo,
	Breadcrumbs,
	Button,
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
	toast,
} from "@nachee/ui";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
	ArrowUpRight,
	Bell,
	BookOpen,
	Calendar,
	ChevronLeft,
	CreditCard,
	FileText,
	Film,
	FolderKanban,
	GraduationCap,
	Grid2X2,
	HelpCircle,
	LayoutDashboard,
	LayoutGrid,
	LogOut,
	MessageSquare,
	Navigation,
	Search,
	Settings,
	ShieldCheck,
} from "lucide-react";
import type * as React from "react";
import { useEffect, useState } from "react";
import { ADMIN_SESSION_QUERY_KEY, signOutAdmin } from "@/lib/admin-auth";
import { useUiStore } from "@/stores/ui-store";

export const ADMIN_NAV_ITEMS = [
	{
		label: "Dashboard",
		section: null,
		to: "/admin",
		icon: LayoutDashboard,
		group: "Core",
	},
	{
		label: "Pages & CMS",
		section: "pages",
		to: "/admin/pages",
		icon: FileText,
		group: "Content",
	},
	{
		label: "Navigation & Brand",
		section: "navigation",
		to: "/admin/navigation",
		icon: Navigation,
		group: "Content",
	},
	{
		label: "Services & Categories",
		section: "services",
		to: "/admin/services",
		icon: Grid2X2,
		group: "Content",
	},
	{
		label: "Works & Gallery",
		section: "works",
		to: "/admin/works",
		icon: FolderKanban,
		group: "Content",
	},
	{
		label: "FAQs & Legal",
		section: "faqs",
		to: "/admin/faqs",
		icon: HelpCircle,
		group: "Content",
	},
	{
		label: "Media Library",
		section: "media",
		to: "/admin/media",
		icon: Film,
		group: "Operations",
	},
	{
		label: "Events & Forms",
		section: "events",
		to: "/admin/events",
		icon: Calendar,
		group: "Operations",
	},
	{
		label: "Enquiries",
		section: "enquiries",
		to: "/admin/enquiries",
		icon: MessageSquare,
		group: "Operations",
	},
	{
		label: "Quotes & Invoices",
		section: "bookings",
		to: "/admin/bookings",
		icon: Calendar,
		group: "Operations",
	},
	{
		label: "Courses & Cohorts",
		section: "courses",
		to: "/admin/courses",
		icon: BookOpen,
		group: "Learning",
	},
	{
		label: "Enrollments & Certs",
		section: "enrollments",
		to: "/admin/enrollments",
		icon: GraduationCap,
		group: "Learning",
	},
	{
		label: "Payments & Refunds",
		section: "payments",
		to: "/admin/payments",
		icon: CreditCard,
		group: "Finance",
	},
	{
		label: "Notifications & Email",
		section: "notifications",
		to: "/admin/notifications",
		icon: Bell,
		group: "System",
	},
	{
		label: "Users, Roles & System",
		section: "system",
		to: "/admin/system",
		icon: Settings,
		group: "System",
	},
] as const;

const DEDICATED_ADMIN_ROUTES = new Set<string>([
	"/admin",
	"/admin/pages",
	"/admin/navigation",
	"/admin/services",
	"/admin/works",
	"/admin/faqs",
	"/admin/enquiries",
	"/admin/bookings",
	"/admin/payments",
	"/admin/events",
	"/admin/courses",
	"/admin/enrollments",
	"/admin/media",
	"/admin/notifications",
	"/admin/system",
]);

const NAV_GROUPS = [
	"Core",
	"Content",
	"Operations",
	"Learning",
	"Finance",
	"System",
] as const;

interface AdminShellProps {
	children: React.ReactNode;
	currentSection?: string;
	staffEmail?: string;
	staffName?: string;
}

export function AdminShell({
	children,
	currentSection = "Dashboard",
	staffEmail,
	staffName,
}: AdminShellProps) {
	const queryClient = useQueryClient();
	const {
		adminDrawerOpen,
		setAdminDrawerOpen,
		adminCommandOpen,
		setAdminCommandOpen,
		adminSidebarCollapsed,
		toggleAdminSidebar,
	} = useUiStore();
	const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
	const navigate = useNavigate();

	const handleSignOut = async () => {
		await signOutAdmin();
		queryClient.setQueryData(ADMIN_SESSION_QUERY_KEY, null);
		queryClient.invalidateQueries({ queryKey: ADMIN_SESSION_QUERY_KEY });
		navigate({ to: "/admin/login", replace: true });
	};
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setAdminCommandOpen(!adminCommandOpen);
			} else if (
				(event.metaKey || event.ctrlKey) &&
				event.key.toLowerCase() === "b"
			) {
				event.preventDefault();
				toggleAdminSidebar();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [adminCommandOpen, setAdminCommandOpen, toggleAdminSidebar]);

	const navContent = (collapsed = false, onNavigate?: () => void) => (
		<nav
			aria-label="Admin navigation"
			className={collapsed ? "space-y-3 px-2.5 py-4" : "space-y-5 p-4"}
		>
			{NAV_GROUPS.map((group, groupIndex) => {
				const items = ADMIN_NAV_ITEMS.filter((i) => i.group === group);
				return (
					<div key={group} className="space-y-1">
						{collapsed ? (
							groupIndex > 0 && (
								<div
									aria-hidden="true"
									className="mx-2 my-2 h-px bg-white/10"
								/>
							)
						) : (
							<p className="text-mono-meta px-3 pb-1 text-white/40">{group}</p>
						)}
						{items.map((item) => {
							const Icon = item.icon;
							const linkClass = collapsed
								? "flex h-11 w-full items-center justify-center rounded-xl text-white/70 transition-all hover:bg-white/10 hover:text-white [&.active]:bg-purple-deep [&.active]:text-white [&.active]:shadow-sm"
								: "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white [&.active]:bg-purple-deep [&.active]:text-white [&.active]:font-semibold";

							if (DEDICATED_ADMIN_ROUTES.has(item.to)) {
								return (
									<Link
										key={item.to}
										to={item.to as "/admin"}
										activeOptions={{ exact: item.to === "/admin" }}
										onClick={onNavigate}
										title={collapsed ? item.label : undefined}
										aria-label={item.label}
										className={linkClass}
									>
										<Icon className="size-4 shrink-0" aria-hidden="true" />
										{!collapsed && (
											<span className="truncate">{item.label}</span>
										)}
									</Link>
								);
							}
							return (
								<Link
									key={item.to}
									to="/admin/$section"
									params={{ section: item.section ?? "system" }}
									onClick={onNavigate}
									title={collapsed ? item.label : undefined}
									aria-label={item.label}
									className={linkClass}
								>
									<Icon className="size-4 shrink-0" aria-hidden="true" />
									{!collapsed && <span className="truncate">{item.label}</span>}
								</Link>
							);
						})}
					</div>
				);
			})}
		</nav>
	);

	return (
		<div className="flex min-h-svh w-full overflow-x-clip bg-editorial text-ink">
			{/* Matte Charcoal Architectural Collapsible Desktop Sidebar */}
			<aside
				className={`relative hidden shrink-0 flex-col border-r border-white/10 bg-stage text-white transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${
					adminSidebarCollapsed ? "w-[76px]" : "w-68"
				}`}
			>
				{/* Floating Sleek Edge Collapse Button attached to the sidebar border */}
				<button
					type="button"
					onClick={toggleAdminSidebar}
					aria-label={
						adminSidebarCollapsed
							? "Expand navigation sidebar"
							: "Collapse navigation sidebar"
					}
					title={
						adminSidebarCollapsed
							? "Expand sidebar (Ctrl+B)"
							: "Collapse sidebar (Ctrl+B)"
					}
					className="absolute top-[50px] -right-3.5 z-40 inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-canvas text-ink shadow-[0_2px_10px_rgba(18,12,24,0.16)] transition-all duration-200 hover:scale-110 hover:border-purple-deep hover:bg-purple-deep hover:text-white"
				>
					<ChevronLeft
						className={`size-3.5 stroke-[2.25] transition-transform duration-300 ${
							adminSidebarCollapsed ? "rotate-180" : ""
						}`}
						aria-hidden="true"
					/>
				</button>

				<div
					className={`flex h-16 items-center border-b border-white/10 ${
						adminSidebarCollapsed
							? "justify-center px-2"
							: "justify-between px-5"
					}`}
				>
					{adminSidebarCollapsed ? (
						<Link
							to="/admin"
							aria-label="Nachee Events Admin Home"
							title="Nachee Events Admin"
							className="inline-flex size-10 items-center justify-center rounded-xl bg-purple-deep font-display text-lg font-bold text-white transition-transform hover:scale-105"
						>
							N
						</Link>
					) : (
						<>
							<Link
								to="/admin"
								aria-label="Nachee Events Admin Home"
								className="inline-flex items-center overflow-hidden"
							>
								<BrandLogo variant="lockup-light" />
							</Link>
							<span className="text-mono-meta shrink-0 text-pink-brand">
								Admin
							</span>
						</>
					)}
				</div>
				<div className="flex-1 overflow-y-auto overflow-x-hidden">
					{navContent(adminSidebarCollapsed)}
				</div>
			</aside>

			{/* Main Workspace Area */}
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border-subtle bg-canvas/95 px-4 backdrop-blur-md sm:px-6 lg:h-16">
					<div className="flex min-w-0 items-center gap-3">
						{/* Mobile Native Top Bar Title (no clunky hamburger sidebar) */}
						<div className="flex min-w-0 items-center gap-2.5 lg:hidden">
							<Link
								to="/admin"
								aria-label="Nachee Admin Home"
								className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-deep text-xs font-bold text-white"
							>
								N
							</Link>
							<p className="truncate font-heading text-base font-bold text-ink">
								{currentSection}
							</p>
						</div>

						{/* Desktop Breadcrumbs */}
						<div className="hidden lg:block">
							<Breadcrumbs
								items={[
									{
										label: "Admin",
										renderLink: (label) => (
											<Link
												to="/admin"
												className="hover:text-purple-brand hover:underline"
											>
												{label}
											</Link>
										),
									},
									...(currentSection !== "Dashboard"
										? [{ label: currentSection }]
										: []),
								]}
							/>
						</div>
					</div>

					<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
						<button
							type="button"
							onClick={() => setAdminCommandOpen(true)}
							aria-label="Search admin modules"
							className="text-mono-meta inline-flex size-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-border-subtle bg-editorial text-ink transition-colors hover:border-ink sm:w-auto sm:rounded-lg sm:px-3"
						>
							<Search className="size-4 sm:size-3.5" aria-hidden="true" />
							<span className="hidden sm:inline">Search</span>
							<kbd className="hidden rounded border border-border-subtle bg-canvas px-1.5 py-0.5 text-[10px] text-ink-muted xl:inline">
								Ctrl K
							</kbd>
						</button>
						<button
							type="button"
							onClick={() => setConfirmDialogOpen(true)}
							aria-label="Publish status"
							title="Publish status"
							className="text-mono-meta inline-flex size-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-border-subtle bg-canvas text-ink transition-colors hover:border-purple-deep hover:bg-purple-deep hover:text-white lg:w-auto lg:rounded-lg lg:px-3"
						>
							<ShieldCheck className="size-4 lg:size-3.5" aria-hidden="true" />
							<span className="hidden lg:inline">Status</span>
						</button>
						<Link
							to="/"
							aria-label="Open Public Site"
							title="Open Public Site"
							className="text-mono-meta inline-flex size-10 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-canvas text-ink transition-colors hover:border-ink md:w-auto md:rounded-lg md:px-3"
						>
							<span className="hidden md:inline">Public Site</span>
							<ArrowUpRight className="size-4 md:size-3.5" aria-hidden="true" />
						</Link>
						{staffEmail && (
							<div
								title={`${staffName ?? "Staff"} (${staffEmail})`}
								className="hidden items-center gap-2 rounded-lg border border-border-subtle bg-editorial/70 px-2.5 py-1.5 xl:flex"
							>
								<span className="inline-flex size-6 items-center justify-center rounded-full bg-purple-deep text-[11px] font-bold text-white">
									{(staffName ?? staffEmail).charAt(0).toUpperCase()}
								</span>
								<span className="max-w-36 truncate text-xs font-medium text-ink">
									{staffName ?? staffEmail}
								</span>
							</div>
						)}
						<button
							type="button"
							onClick={handleSignOut}
							aria-label="Sign out"
							title="Sign out"
							className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-canvas text-ink-secondary transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 sm:rounded-lg"
						>
							<LogOut className="size-4" aria-hidden="true" />
						</button>
					</div>
				</header>

				<main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
					{children}
				</main>
			</div>

			{/* Native-App Mobile Admin Bottom Tab Bar + Rounded Bottom Sheet for All Modules (lg:hidden) */}
			<nav
				aria-label="Mobile admin navigation"
				className="fixed inset-x-0 bottom-0 z-40 w-full max-w-[100vw] border-t border-border-subtle bg-canvas/95 px-2 pt-1.5 backdrop-blur-lg pb-safe lg:hidden"
			>
				<div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
					{(
						[
							{
								to: "/admin",
								label: "Home",
								icon: LayoutDashboard,
								exact: true,
							},
							{
								to: "/admin/pages",
								label: "CMS",
								icon: FileText,
								exact: false,
							},
							{
								to: "/admin/bookings",
								label: "Quotes",
								icon: Calendar,
								exact: false,
							},
							{
								to: "/admin/courses",
								label: "Courses",
								icon: BookOpen,
								exact: false,
							},
						] as const
					).map((item) => {
						const Icon = item.icon;
						const active = item.exact
							? pathname === item.to
							: pathname.startsWith(item.to);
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

					{/* "More" Native Bottom Sheet Trigger */}
					<Sheet open={adminDrawerOpen} onOpenChange={setAdminDrawerOpen}>
						<SheetTrigger asChild>
							<button
								type="button"
								aria-label="All admin modules"
								className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
									adminDrawerOpen
										? "bg-[#f3eff8] text-purple-deep"
										: "text-ink-muted hover:text-ink"
								}`}
							>
								<LayoutGrid className="size-5" aria-hidden="true" />
								<span>More</span>
							</button>
						</SheetTrigger>
						<SheetContent
							side="bottom"
							className="max-h-[82svh] rounded-t-3xl border-t border-border-subtle bg-canvas p-0 text-ink"
						>
							<SheetHeader className="border-b border-border-subtle px-5 py-4 text-left">
								<SheetTitle className="font-heading text-lg font-bold text-ink">
									All Admin Modules
								</SheetTitle>
								<SheetDescription className="text-xs text-ink-muted">
									Jump to any Nachee Events workspace
								</SheetDescription>
							</SheetHeader>
							<div className="overflow-y-auto p-4 pb-safe">
								<div className="grid grid-cols-3 gap-2.5">
									{ADMIN_NAV_ITEMS.map((item) => {
										const Icon = item.icon;
										const active =
											item.to === "/admin"
												? pathname === "/admin"
												: pathname.startsWith(item.to);
										return (
											<button
												key={item.to}
												type="button"
												onClick={() => {
													setAdminDrawerOpen(false);
													if (DEDICATED_ADMIN_ROUTES.has(item.to)) {
														void navigate({ to: item.to as "/admin" });
													} else {
														void navigate({
															to: "/admin/$section",
															params: { section: item.section ?? "system" },
														});
													}
												}}
												className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border p-2.5 text-center transition-colors cursor-pointer ${
													active
														? "border-purple-deep bg-[#f3eff8] text-purple-deep"
														: "border-border-subtle bg-editorial/40 text-ink hover:border-purple-brand/40"
												}`}
											>
												<Icon className="size-5 shrink-0" aria-hidden="true" />
												<span className="line-clamp-2 text-[11px] font-semibold leading-tight">
													{item.label}
												</span>
											</button>
										);
									})}
								</div>
								<div className="mt-4 border-t border-border-subtle pt-3">
									<Link
										to="/"
										onClick={() => setAdminDrawerOpen(false)}
										className="flex min-h-11 w-full items-center justify-between rounded-xl border border-border-subtle bg-editorial/50 px-4 text-xs font-semibold text-ink"
									>
										<span>View Public Website</span>
										<ArrowUpRight className="size-4 text-purple-brand" />
									</Link>
								</div>
							</div>
						</SheetContent>
					</Sheet>
				</div>
			</nav>

			{/* Global Admin Command Search */}
			<CommandDialog
				open={adminCommandOpen}
				onOpenChange={setAdminCommandOpen}
				title="Admin quick navigation"
				description="Jump to any Nachee Events admin module"
			>
				<CommandInput placeholder="Search admin modules..." />
				<CommandList>
					<CommandEmpty>No matching admin module.</CommandEmpty>
					<CommandGroup heading="Modules">
						{ADMIN_NAV_ITEMS.map((item) => {
							const Icon = item.icon;
							return (
								<CommandItem
									key={item.to}
									value={`${item.label} ${item.group}`}
									onSelect={() => {
										setAdminCommandOpen(false);
										if (DEDICATED_ADMIN_ROUTES.has(item.to)) {
											void navigate({ to: item.to as "/admin" });
										} else {
											void navigate({
												to: "/admin/$section",
												params: { section: item.section ?? "system" },
											});
										}
									}}
								>
									<Icon className="size-4 text-purple-brand" />
									<span>{item.label}</span>
									<span className="ml-auto text-xs text-ink-muted">
										{item.group}
									</span>
								</CommandItem>
							);
						})}
					</CommandGroup>
				</CommandList>
			</CommandDialog>

			{/* Consequential Action Confirmation Pattern */}
			<Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Public Snapshot &amp; Auth Status</DialogTitle>
						<DialogDescription>
							Server RBAC, mandatory admin MFA, and event-driven public
							projection invalidation (with SHA-256 ETag / 304 support) are
							active. No background database polling is used.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setConfirmDialogOpen(false)}
						>
							Close
						</Button>
						<Button
							variant="deep"
							onClick={() => {
								setConfirmDialogOpen(false);
								toast.success("Publish status checked");
							}}
						>
							Acknowledge
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
