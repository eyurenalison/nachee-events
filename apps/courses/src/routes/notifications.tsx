import { Button, StateView, toast } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowUpRight,
	Award,
	Bell,
	CheckCheck,
	CreditCard,
	RefreshCw,
	SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";

interface LearnerNotification {
	id: string;
	category: "course" | "payment" | "certificate";
	title: string;
	body: string;
	actionTo: string;
	actionLabel: string;
	createdAt: string;
	read: boolean;
}

const INITIAL_NOTIFICATIONS: LearnerNotification[] = [
	{
		id: "ntf-1",
		category: "course",
		title: "Module 1 Lessons Unlocked — Spring 2027 Cohort",
		body: "Your Spring 2027 Luxury Event Direction Cohort is live. Watch Consultation Architecture & Client Briefing in 720p HD.",
		actionTo: "/learn/luxury-wedding-planning-mastery",
		actionLabel: "Open Lesson",
		createdAt: "Today · 09:30",
		read: false,
	},
	{
		id: "ntf-2",
		category: "payment",
		title: "Enrollment Payment Confirmed (₦250,000)",
		body: "Your tuition payment for Spring 2027 Luxury Event Direction Cohort has been verified and your seat is confirmed.",
		actionTo: "/cohorts/spring-2027-luxury-event-direction",
		actionLabel: "View Cohort",
		createdAt: "Yesterday · 16:15",
		read: true,
	},
	{
		id: "ntf-3",
		category: "certificate",
		title: "Certificate Tracking Active",
		body: "Complete 85% of required lessons to automatically unlock your verified Nachee Events PDF certificate.",
		actionTo: "/learn/luxury-wedding-planning-mastery",
		actionLabel: "Check Progress",
		createdAt: "Dec 27 · 14:00",
		read: true,
	},
];

function NotificationsPage() {
	const [tab, setTab] = useState<"inbox" | "preferences">("inbox");
	const [filterUnread, setFilterUnread] = useState(false);
	const [items, setItems] = useState<LearnerNotification[]>(
		INITIAL_NOTIFICATIONS,
	);

	// Preferences state
	const [inAppEnabled, setInAppEnabled] = useState(true);
	const [transactionalEmail, setTransactionalEmail] = useState(true);
	const [cohortAnnouncements, setCohortAnnouncements] = useState(true);
	const [eventReminders, setEventReminders] = useState(true);
	const [marketingConsent, setMarketingConsent] = useState(false);

	const unreadCount = items.filter((n) => !n.read).length;
	const visibleItems = filterUnread ? items.filter((n) => !n.read) : items;

	function markRead(id: string) {
		setItems((prev) =>
			prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
		);
	}

	function markAllRead() {
		setItems((prev) => prev.map((n) => ({ ...n, read: true })));
		toast.success("All notifications marked as read.");
	}

	return (
		<div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
			{/* Header */}
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
				<div>
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-brand">
						Learner Inbox
					</p>
					<h1 className="font-heading mt-1 text-3xl font-bold text-ink">
						Notifications &amp; Preferences
					</h1>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => toast.success("Inbox refreshed.")}
					>
						<RefreshCw className="mr-1.5 size-3.5" />
						Refresh
					</Button>
					{unreadCount > 0 && (
						<Button
							type="button"
							size="sm"
							variant="deep"
							onClick={markAllRead}
						>
							<CheckCheck className="mr-1.5 size-3.5" />
							Mark All Read ({unreadCount})
						</Button>
					)}
				</div>
			</div>

			{/* Tabs */}
			<div className="flex items-center justify-between border-b border-border-subtle">
				<div className="flex gap-2">
					<button
						type="button"
						onClick={() => setTab("inbox")}
						className={`inline-flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
							tab === "inbox"
								? "border-purple-deep text-purple-deep"
								: "border-transparent text-ink-muted hover:text-ink"
						}`}
					>
						<Bell className="size-4" />
						Inbox ({unreadCount} unread)
					</button>
					<button
						type="button"
						onClick={() => setTab("preferences")}
						className={`inline-flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
							tab === "preferences"
								? "border-purple-deep text-purple-deep"
								: "border-transparent text-ink-muted hover:text-ink"
						}`}
					>
						<SlidersHorizontal className="size-4" />
						Preferences &amp; Consent
					</button>
				</div>

				{tab === "inbox" && (
					<label className="inline-flex items-center gap-2 pb-1 text-xs font-medium text-ink-secondary cursor-pointer">
						<input
							type="checkbox"
							checked={filterUnread}
							onChange={(e) => setFilterUnread(e.target.checked)}
							className="size-4 accent-purple-deep"
						/>
						Unread only
					</label>
				)}
			</div>

			{/* Inbox List */}
			{tab === "inbox" &&
				(visibleItems.length === 0 ? (
					<StateView
						variant="empty"
						title="You're all caught up"
						description="Cohort announcements, payment receipts, and certificate notices load on action without background polling."
					/>
				) : (
					<div className="space-y-3">
						{visibleItems.map((item) => {
							const Icon =
								item.category === "certificate"
									? Award
									: item.category === "payment"
										? CreditCard
										: Bell;
							return (
								<article
									key={item.id}
									className={`rounded-2xl border p-5 transition-colors ${
										item.read
											? "border-border-subtle bg-canvas"
											: "border-purple-brand/40 bg-[#f7f4fb]"
									}`}
								>
									<div className="flex items-start justify-between gap-4">
										<div className="flex items-start gap-3.5">
											<div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f3eff8] text-purple-deep">
												<Icon className="size-4" />
											</div>
											<div className="space-y-1">
												<div className="flex flex-wrap items-center gap-2">
													<h2 className="text-sm font-bold text-ink">
														{item.title}
													</h2>
													{!item.read && (
														<span className="rounded-full bg-purple-deep px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">
															New
														</span>
													)}
												</div>
												<p className="text-sm leading-relaxed text-ink-secondary">
													{item.body}
												</p>
												<p className="font-mono text-[11px] text-ink-muted">
													{item.createdAt}
												</p>
											</div>
										</div>
									</div>

									<div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-border-subtle/70 pt-3">
										{!item.read && (
											<button
												type="button"
												onClick={() => markRead(item.id)}
												className="text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
											>
												Mark as read
											</button>
										)}
										<Link
											to={item.actionTo}
											onClick={() => markRead(item.id)}
											className="inline-flex items-center gap-1 rounded-full bg-[#160b24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-purple-brand"
										>
											<span>{item.actionLabel}</span>
											<ArrowUpRight className="size-3.5" />
										</Link>
									</div>
								</article>
							);
						})}
					</div>
				))}

			{/* Preferences & Marketing Consent */}
			{tab === "preferences" && (
				<div className="space-y-4 rounded-2xl border border-border-subtle bg-canvas p-6">
					<h2 className="font-heading text-lg font-bold text-ink">
						Communication &amp; Consent Settings
					</h2>
					<div className="divide-y divide-border-subtle">
						<label className="flex items-start justify-between gap-4 py-3.5 text-sm cursor-pointer">
							<div>
								<p className="font-semibold text-ink">In-App Notifications</p>
								<p className="text-xs text-ink-secondary">
									Show cohort releases, payment confirmations, and certificate
									updates in your inbox.
								</p>
							</div>
							<input
								type="checkbox"
								checked={inAppEnabled}
								onChange={(e) => setInAppEnabled(e.target.checked)}
								className="mt-1 size-4 accent-purple-deep"
							/>
						</label>

						<label className="flex items-start justify-between gap-4 py-3.5 text-sm cursor-pointer">
							<div>
								<p className="font-semibold text-ink">
									Transactional Email Receipts
								</p>
								<p className="text-xs text-ink-secondary">
									Payment confirmations, enrollment tickets, and security
									alerts.
								</p>
							</div>
							<input
								type="checkbox"
								checked={transactionalEmail}
								onChange={(e) => setTransactionalEmail(e.target.checked)}
								className="mt-1 size-4 accent-purple-deep"
							/>
						</label>

						<label className="flex items-start justify-between gap-4 py-3.5 text-sm cursor-pointer">
							<div>
								<p className="font-semibold text-ink">
									Cohort Announcements &amp; Lesson Releases
								</p>
								<p className="text-xs text-ink-secondary">
									Instructor updates and weekly module unlock reminders.
								</p>
							</div>
							<input
								type="checkbox"
								checked={cohortAnnouncements}
								onChange={(e) => setCohortAnnouncements(e.target.checked)}
								className="mt-1 size-4 accent-purple-deep"
							/>
						</label>

						<label className="flex items-start justify-between gap-4 py-3.5 text-sm cursor-pointer">
							<div>
								<p className="font-semibold text-ink">
									Special Event Reminders
								</p>
								<p className="text-xs text-ink-secondary">
									48-hour check-in and private virtual link notices for
									registered workshops.
								</p>
							</div>
							<input
								type="checkbox"
								checked={eventReminders}
								onChange={(e) => setEventReminders(e.target.checked)}
								className="mt-1 size-4 accent-purple-deep"
							/>
						</label>

						<label className="flex items-start justify-between gap-4 py-3.5 text-sm cursor-pointer">
							<div>
								<p className="font-semibold text-ink">
									Marketing &amp; New Cohort Invitations (Optional)
								</p>
								<p className="text-xs text-ink-secondary">
									Opt in to hear about future Nachee Events cohorts and studio
									workshops. Off by default.
								</p>
							</div>
							<input
								type="checkbox"
								checked={marketingConsent}
								onChange={(e) => setMarketingConsent(e.target.checked)}
								className="mt-1 size-4 accent-purple-deep"
							/>
						</label>
					</div>

					<div className="flex justify-end pt-2">
						<Button
							type="button"
							variant="deep"
							onClick={() =>
								toast.success("Saved notification & consent preferences.")
							}
						>
							Save Preferences
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}

export const Route = createFileRoute("/notifications")({
	component: NotificationsPage,
});
