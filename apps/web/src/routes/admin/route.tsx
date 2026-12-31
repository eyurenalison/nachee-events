import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { ADMIN_NAV_ITEMS, AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_SESSION_QUERY_KEY, fetchAdminSession } from "@/lib/admin-auth";

function AdminLayout() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const navigate = useNavigate();
	const isPublicAdminRoute =
		pathname === "/admin/login" ||
		pathname === "/admin/login/" ||
		pathname === "/admin/accept-invite" ||
		pathname === "/admin/accept-invite/";

	const {
		data: principal,
		isPending,
		isFetched,
	} = useQuery({
		queryKey: ADMIN_SESSION_QUERY_KEY,
		queryFn: fetchAdminSession,
		retry: false,
		staleTime: 60_000,
		enabled: !isPublicAdminRoute,
	});

	useEffect(() => {
		if (!isPublicAdminRoute && isFetched && !principal) {
			navigate({ to: "/admin/login", replace: true });
		}
	}, [isPublicAdminRoute, isFetched, principal, navigate]);

	if (isPublicAdminRoute) {
		return <Outlet />;
	}

	if (isPending || !principal) {
		return (
			<div className="flex min-h-svh items-center justify-center bg-editorial px-6 text-ink">
				<div className="flex items-center gap-3 border border-border-subtle bg-canvas px-6 py-4 shadow-sm">
					<Loader2 className="size-4 animate-spin text-purple-brand" />
					<span className="text-sm font-medium text-ink-secondary">
						Verifying staff session…
					</span>
				</div>
			</div>
		);
	}

	const current = ADMIN_NAV_ITEMS.find((item) => item.to === pathname);

	return (
		<AdminShell
			currentSection={current?.label ?? "Operations"}
			staffEmail={principal.email}
			staffName={principal.name}
		>
			<Outlet />
		</AdminShell>
	);
}

export const Route = createFileRoute("/admin")({
	component: AdminLayout,
});
