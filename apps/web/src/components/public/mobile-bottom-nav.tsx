import { Link, useRouterState } from "@tanstack/react-router";
import { GraduationCap, Grid2X2, Home, Images, LayoutGrid } from "lucide-react";
import { getCoursesWebUrl } from "@/lib/api";
import { useUiStore } from "@/stores/ui-store";

export function MobileBottomNav() {
	const { mobileMenuOpen, setMobileMenuOpen } = useUiStore();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const coursesUrl = getCoursesWebUrl();

	const tabClass = (active: boolean) =>
		`flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors ${
			active
				? "bg-blush/70 text-purple-deep"
				: "text-ink-muted hover:text-purple-brand"
		}`;

	return (
		<nav
			aria-label="Mobile quick navigation"
			className="fixed inset-x-0 bottom-0 z-40 w-full max-w-[100vw] border-t border-border-subtle bg-canvas/95 px-2 pt-1.5 backdrop-blur-lg pb-safe lg:hidden"
		>
			<div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
				<Link to="/" className={tabClass(pathname === "/")}>
					<Home className="size-5" aria-hidden="true" />
					<span>Home</span>
				</Link>

				<Link
					to="/services"
					className={tabClass(pathname.startsWith("/services"))}
				>
					<Grid2X2 className="size-5" aria-hidden="true" />
					<span>Services</span>
				</Link>

				<Link
					to="/gallery"
					className={tabClass(pathname.startsWith("/gallery"))}
				>
					<Images className="size-5" aria-hidden="true" />
					<span>Gallery</span>
				</Link>

				<a
					href={coursesUrl}
					className={tabClass(pathname.startsWith("/courses"))}
				>
					<GraduationCap className="size-5" aria-hidden="true" />
					<span>Courses</span>
				</a>

				<button
					type="button"
					onClick={() => setMobileMenuOpen(true)}
					aria-label="Open more navigation options"
					className={`${tabClass(
						mobileMenuOpen ||
							pathname.startsWith("/works") ||
							pathname.startsWith("/events") ||
							pathname.startsWith("/about") ||
							pathname.startsWith("/faqs"),
					)} cursor-pointer`}
				>
					<LayoutGrid className="size-5" aria-hidden="true" />
					<span>More</span>
				</button>
			</div>
		</nav>
	);
}
