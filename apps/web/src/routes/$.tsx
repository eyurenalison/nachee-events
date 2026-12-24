import { Button, StateView } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";

function NotFoundPage() {
	return (
		<div className="mx-auto max-w-3xl px-4 py-20">
			<StateView
				variant="empty"
				title="Page not found"
				description="The page you requested does not exist or may have moved."
			>
				<div className="flex flex-wrap justify-center gap-3">
					<Button asChild>
						<Link to="/">Back to Home</Link>
					</Button>
					<Button asChild variant="outline">
						<Link to="/services">Explore Services</Link>
					</Button>
				</div>
			</StateView>
		</div>
	);
}

export const Route = createFileRoute("/$")({
	component: NotFoundPage,
});
