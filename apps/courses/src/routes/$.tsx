import { Button, StateView } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";

function CoursesNotFoundPage() {
	return (
		<StateView
			variant="empty"
			title="Learning page not found"
			description="Return to My Learning or browse available courses."
		>
			<Button asChild>
				<Link to="/">Back to My Learning</Link>
			</Button>
		</StateView>
	);
}

export const Route = createFileRoute("/$")({
	component: CoursesNotFoundPage,
});
