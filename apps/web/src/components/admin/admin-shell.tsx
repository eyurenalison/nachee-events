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
import { Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowUpRight,
	Bell,
	BookOpen,
	Calendar,
	CreditCard,
	FileText,
	Film,
	FolderKanban,
	GraduationCap,
	Grid2X2,
	HelpCircle,
	LayoutDashboard,
	Menu,
	MessageSquare,
	Navigation,
	Search,
	Settings,
	ShieldCheck,
} from "lucide-react";
import type * as React from "react";
import { useEffect, useState } from "react";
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
}

export function AdminShell({
	children,
	currentSection = "Dashboard",
}: AdminShellProps) {
	const {
		adminDrawerOpen,
		setAdminDrawerOpen,
		adminCommandOpen,
		setAdminCommandOpen,
	} = useUiStore();
	const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
	const navigate = useNavigate();

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setAdminCommandOpen(!adminCommandOpen);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [adminCommandOpen, setAdminCommandOpen]);

	const navContent = (onNavigate?: () => void) => (
		<nav aria-label="Admin navigation" className="space-y-5 p-4">
			{NAV_GROUPS.map((group) => {
				const items = ADMIN_NAV_ITEMS.filter((i) => i.group === group);
				return (
					<div key={group} className="space-y-1">
						<p className="text-mono-meta px-3 pb-1 text-white/40">{group}</p>
						{items.map((item) => {
							const Icon = item.icon;
							const linkClass =
								"flex min-h-11 items-center gap-3 px-3 py-2 text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white [&.active]:bg-purple-deep [&.active]:text-white [&.active]:font-semibold";

							if (DEDICATED_ADMIN_ROUTES.has(item.to)) {
								return (
									<Link
										key={item.to}
										to={item.to as "/admin"}
										activeOptions={{ exact: item.to === "/admin" }}
										onClick={onNavigate}
										className={linkClass}
									>
										<Icon className="size-4 shrink-0" aria-hidden="true" />
										<span className="truncate">{item.label}</span>
									</Link>
								);
							}
							return (
								<Link
									key={item.to}
									to="/admin/$section"
									params={{ section: item.section ?? "system" }}
									onClick={onNavigate}
									className={linkClass}
								>
									<Icon className="size-4 shrink-0" aria-hidden="true" />
									<span className="truncate">{item.label}</span>
								</Link>
							);
						})}
					</div>
				);
			})}
		</nav>
	);

	return (
		<div className="flex min-h-svh bg-editorial text-ink">
			{/* Matte Charcoal Architectural Desktop Sidebar */}
			<aside className="hidden w-68 shrink-0 flex-col border-r border-white/10 bg-stage text-white lg:flex">
				<div className="flex h-20 items-center justify-between border-b border-white/10 px-5">
					<Link
						to="/admin"
						aria-label="Nachee Events Admin Home"
						className="inline-flex items-center"
					>
						<BrandLogo variant="lockup-light" />
					</Link>
					<span className="text-mono-meta text-pink-brand">Admin</span>
				</div>
				<div className="flex-1 overflow-y-auto">{navContent()}</div>
				<div className="border-t border-white/10 p-4">
					<Link
						to="/"
						className="text-mono-meta flex min-h-11 w-full items-center justify-between border border-white/20 px-3.5 text-white/80 transition-colors hover:border-pink-brand hover:text-pink-brand"
					>
						<span>Public Site</span>
						<ArrowUpRight className="size-3.5" />
					</Link>
				</div>
			</aside>

			{/* Main Workspace Area */}
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-canvas/95 px-4 py-2 backdrop-blur-md sm:px-6">
					<div className="flex items-center gap-3">
						{/* Mobile / Tablet Drawer Trigger */}
						<Sheet open={adminDrawerOpen} onOpenChange={setAdminDrawerOpen}>
							<SheetTrigger asChild>
								<button
									type="button"
									aria-label="Open admin menu"
									className="inline-flex size-11 items-center justify-center border border-ink bg-canvas text-ink hover:bg-editorial lg:hidden cursor-pointer"
								>
									<Menu className="size-5" aria-hidden="true" />
								</button>
							</SheetTrigger>
							<SheetContent
								side="left"
								className="w-80 border-r border-white/10 bg-stage p-0 text-white"
							>
								<SheetHeader className="border-b border-white/10 px-5 py-5 text-left">
									<SheetTitle className="flex items-center">
										<BrandLogo variant="light" className="h-20" />
									</SheetTitle>
									<SheetDescription className="text-mono-meta text-white/50">
										CMS &amp; Operations Workspace
									</SheetDescription>
								</SheetHeader>
								<div className="flex-1 overflow-y-auto">
									{navContent(() => setAdminDrawerOpen(false))}
								</div>
								<div className="border-t border-white/10 p-4">
									<Link
										to="/"
										onClick={() => setAdminDrawerOpen(false)}
										className="text-mono-meta flex min-h-11 w-full items-center justify-between border border-white/20 px-3.5 text-white/85 hover:border-pink-brand hover:text-pink-brand"
									>
										<span>Public Site</span>
										<ArrowUpRight className="size-3.5" />
									</Link>
								</div>
							</SheetContent>
						</Sheet>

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

					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => setAdminCommandOpen(true)}
							aria-label="Search admin modules"
							className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-border-subtle bg-editorial px-3.5 text-ink transition-colors hover:border-ink cursor-pointer"
						>
							<Search className="size-3.5" aria-hidden="true" />
							<span className="hidden sm:inline">Search</span>
							<kbd className="hidden border border-border-subtle bg-canvas px-1.5 py-0.5 text-[10px] text-ink-muted md:inline">
								Ctrl K
							</kbd>
						</button>
						<button
							type="button"
							onClick={() => setConfirmDialogOpen(true)}
							className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-ink bg-canvas px-3.5 text-ink transition-colors hover:bg-purple-deep hover:border-purple-deep hover:text-white cursor-pointer"
						>
							<ShieldCheck className="size-3.5" aria-hidden="true" />
							<span className="hidden sm:inline">Publish Status</span>
						</button>
					</div>
				</header>

				<main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
					{children}
				</main>
			</div>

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
