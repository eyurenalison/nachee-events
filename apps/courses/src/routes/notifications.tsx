import { StateView } from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";

function NotificationsPage() {
	return (
		<div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
			<h1 className="text-display-section text-purple-deep">Notifications</h1>
			<StateView
				variant="empty"
				title="No notifications yet"
				description="In-app cohort announcements, payment receipts, and certificate notices load on focus/action without background polling."
			/>
		</div>
	);
}

export const Route = createFileRoute("/notifications")({
	component: NotificationsPage,
});
