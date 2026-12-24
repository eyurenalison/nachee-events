import {
	createFileRoute,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { ADMIN_NAV_ITEMS, AdminShell } from "@/components/admin/admin-shell";

function AdminLayout() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const current = ADMIN_NAV_ITEMS.find((item) => item.to === pathname);

	return (
		<AdminShell currentSection={current?.label ?? "Operations"}>
			<Outlet />
		</AdminShell>
	);
}

export const Route = createFileRoute("/admin")({
	component: AdminLayout,
});
