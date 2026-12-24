import { Link } from "@tanstack/react-router";
import { Calendar, Grid2X2, Home, Image, MessageCircle } from "lucide-react";

const MOBILE_TABS = [
	{ label: "Home", to: "/", icon: Home },
	{ label: "Services", to: "/services", icon: Grid2X2 },
	{ label: "Works", to: "/works", icon: Image },
	{ label: "Events", to: "/events", icon: Calendar },
	{ label: "Consult", to: "/consult", icon: MessageCircle },
] as const;

export function MobileBottomNav() {
	return (
		<nav
			aria-label="Mobile quick navigation"
			className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-canvas/95 backdrop-blur-md pb-safe lg:hidden"
		>
			<ul className="mx-auto grid max-w-lg grid-cols-5">
				{MOBILE_TABS.map((tab) => {
					const Icon = tab.icon;
					return (
						<li key={tab.to}>
							<Link
								to={tab.to}
								className="flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-xs font-semibold text-ink-muted transition-colors hover:text-purple-brand [&.active]:text-purple-deep"
							>
								<Icon className="size-5" aria-hidden="true" />
								<span>{tab.label}</span>
							</Link>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
