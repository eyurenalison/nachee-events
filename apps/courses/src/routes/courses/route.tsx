import { createFileRoute, Outlet } from "@tanstack/react-router";

function CoursesLayout() {
	return <Outlet />;
}

export const Route = createFileRoute("/courses")({
	component: CoursesLayout,
});
