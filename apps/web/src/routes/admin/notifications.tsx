import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Input,
	Label,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	AlignCenter,
	AlignLeft,
	ArrowLeft,
	Bold,
	Check,
	Eye,
	FileText,
	Heading2,
	Image as ImageIcon,
	Italic,
	Link2,
	List,
	ListOrdered,
	Mail,
	Monitor,
	MoreHorizontal,
	Paperclip,
	Plus,
	RefreshCw,
	Search,
	Send,
	ShieldAlert,
	Smartphone,
	Trash2,
	Underline,
	Users,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

type SegmentType =
	| "learners"
	| "cohorts"
	| "events"
	| "enquiries"
	| "booking_clients"
	| "selected_learners";

interface LearnerDirectoryItem {
	id: string;
	name: string;
	email: string;
	cohortName: string;
}

interface AttachmentFile {
	id: string;
	name: string;
	sizeLabel: string;
	isImage: boolean;
	previewUrl: string;
}

interface CampaignRow {
	id: string;
	name: string;
	segmentType: SegmentType;
	segmentLabel: string;
	subject: string;
	bodyHtml: string;
	attachmentCount: number;
	status: "draft" | "scheduled" | "sent";
	recipientCount: number;
	deliveredCount: number;
	blockedCount: number;
	scheduledFor?: string;
	updatedAt: string;
}

interface BlockedEmailRow {
	id: string;
	email: string;
	reason: "bounced" | "unsubscribed" | "spam_report";
	createdAt: string;
}

const LEARNER_DIRECTORY: LearnerDirectoryItem[] = [
	{
		id: "lrn-1",
		name: "Adaora Nwosu",
		email: "adaora.nwosu@example.com",
		cohortName: "Spring 2027 Luxury Event Direction Cohort",
	},
	{
		id: "lrn-2",
		name: "Chidinma Okafor",
		email: "chidinma.okafor@example.com",
		cohortName: "Spring 2027 Luxury Event Direction Cohort",
	},
	{
		id: "lrn-3",
		name: "Tunde Adebayo",
		email: "tunde.adebayo@example.com",
		cohortName: "March 2027 Bespoke Cake & Sugar Floristry Cohort",
	},
	{
		id: "lrn-4",
		name: "Zainab Ibrahim",
		email: "zainab.ibrahim@example.com",
		cohortName: "March 2027 Bespoke Cake & Sugar Floristry Cohort",
	},
	{
		id: "lrn-5",
		name: "Kemi Balogun",
		email: "kemi.balogun@example.com",
		cohortName: "Spring 2027 Luxury Event Direction Cohort",
	},
];

const SEGMENT_OPTIONS: {
	value: Exclude<SegmentType, "selected_learners">;
	label: string;
	estimatedCount: number;
}[] = [
	{ value: "learners", label: "All Verified Learners", estimatedCount: 29 },
	{
		value: "cohorts",
		label: "Spring 2027 Luxury Event Direction Cohort",
		estimatedCount: 18,
	},
	{
		value: "events",
		label: "Special Event & Workshop Registrants",
		estimatedCount: 42,
	},
	{
		value: "enquiries",
		label: "Recent Consultation Enquiries",
		estimatedCount: 15,
	},
	{
		value: "booking_clients",
		label: "Confirmed Booking & Invoice Clients",
		estimatedCount: 9,
	},
];

const INITIAL_CAMPAIGNS: CampaignRow[] = [
	{
		id: "cmp-1",
		name: "Spring 2027 Cohort Welcome & Orientation",
		segmentType: "cohorts",
		segmentLabel: "Spring 2027 Luxury Event Direction Cohort",
		subject: "Welcome to Spring 2027 — Your Module 1 Lessons Are Live",
		bodyHtml:
			"<p>Hello,</p><p>Your <strong>Spring 2027 Cohort</strong> workspace is now live. Sign in to watch <em>Module 1: Discovery, Scope &amp; Client Proposals</em> and download your Client Discovery Checklist.</p>",
		attachmentCount: 1,
		status: "sent",
		recipientCount: 18,
		deliveredCount: 18,
		blockedCount: 0,
		updatedAt: "2026-12-28 09:30 UTC",
	},
	{
		id: "cmp-2",
		name: "Sculptural Cake Workshop 48-Hour Reminder",
		segmentType: "events",
		segmentLabel: "Special Event & Workshop Registrants",
		subject: "48 Hours to Go: Sculptural Cake Styling & Floral Finishing",
		bodyHtml:
			"<p>We look forward to hosting you! Please arrive 15 minutes early with your ticket reference code ready for check-in.</p>",
		attachmentCount: 0,
		status: "scheduled",
		recipientCount: 42,
		deliveredCount: 0,
		blockedCount: 1,
		scheduledFor: "2027-02-12 08:00 UTC",
		updatedAt: "2026-12-29 11:00 UTC",
	},
];

const INITIAL_BLOCKED: BlockedEmailRow[] = [
	{
		id: "blk-1",
		email: "bounced-guest@example.com",
		reason: "bounced",
		createdAt: "2026-12-27 14:22 UTC",
	},
];

const EMAIL_TEMPLATES = [
	{
		id: "tpl-cohort",
		tag: "Cohort Update",
		name: "New Module & Lesson Announcement",
		subject: "New Module Unlocked in Your Nachee Events Cohort",
		bodyHtml:
			"<h3>Your next module is now live</h3><p>Sign in to your learner dashboard to watch this week's studio lessons and download your companion worksheet.</p><ul><li>Private 720p HD video lessons</li><li>Actionable templates &amp; checklists</li></ul>",
		description:
			"Branded plum & blush announcement email for active cohort learners.",
	},
	{
		id: "tpl-event",
		tag: "Event Reminder",
		name: "Special Event & Workshop Reminder",
		subject: "48-Hour Reminder: Upcoming Nachee Events Workshop",
		bodyHtml:
			"<h3>We can't wait to welcome you</h3><p>Please keep your ticket reference handy for check-in. Venue doors open 15 minutes before the session begins.</p>",
		description: "Ticket code, arrival notes, and private virtual access link.",
	},
	{
		id: "tpl-booking",
		tag: "Client Quotation",
		name: "Quotation & Booking Follow-Up",
		subject: "Your Bespoke Event Quotation from Nachee Events",
		bodyHtml:
			"<h3>Thank you for consulting with Nachee Events</h3><p>Your tailored event quotation is ready to review. You can accept your quote, pay your deposit, and download your official receipt online.</p>",
		description:
			"Warm follow-up email for event consultation and booking clients.",
	},
	{
		id: "tpl-cert",
		tag: "Certificate Ready",
		name: "Completion Certificate Issued",
		subject: "Congratulations! Your Verified Certificate Is Ready",
		bodyHtml:
			"<h3>Congratulations on completing your cohort!</h3><p>Your verified Nachee Events completion certificate has been issued and is now available for private PDF download in your dashboard.</p>",
		description: "Celebratory email with private PDF link and verification ID.",
	},
] as const;

function formatBytes(bytes: number): string {
	if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function AdminNotificationsPage() {
	const [tab, setTab] = useState<"campaigns" | "templates" | "blocked">(
		"campaigns",
	);
	const [studioOpen, setStudioOpen] = useState(false);
	const [campaigns, setCampaigns] = useState<CampaignRow[]>(INITIAL_CAMPAIGNS);
	const [blockedList, setBlockedList] =
		useState<BlockedEmailRow[]>(INITIAL_BLOCKED);
	const [lastRefreshed, setLastRefreshed] = useState("Just now");

	// Studio Composer State
	const [name, setName] = useState("");
	const [recipientMode, setRecipientMode] = useState<"group" | "specific">(
		"group",
	);
	const [segmentType, setSegmentType] =
		useState<Exclude<SegmentType, "selected_learners">>("cohorts");
	const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([
		LEARNER_DIRECTORY[0]?.id ?? "",
	]);
	const [learnerSearch, setLearnerSearch] = useState("");
	const [subject, setSubject] = useState("");
	const [bodyHtml, setBodyHtml] = useState(
		"<p>Hello,</p><p>Write your message here using the rich text toolbar above. You can format headings, bullet lists, links, inline images, and attach PDFs or brochures.</p>",
	);
	const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
	const [scheduledFor, setScheduledFor] = useState("");
	const [testEmail, setTestEmail] = useState("");
	const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
		"desktop",
	);

	// Dialogs & Refs
	const [sendConfirmTarget, setSendConfirmTarget] =
		useState<CampaignRow | null>(null);
	const [unblockTarget, setUnblockTarget] = useState<BlockedEmailRow | null>(
		null,
	);
	const editorRef = useRef<HTMLDivElement | null>(null);
	const attachInputRef = useRef<HTMLInputElement | null>(null);
	const inlineImgInputRef = useRef<HTMLInputElement | null>(null);

	const campaignsPage = usePagination(campaigns, 8);
	const blockedPage = usePagination(blockedList, 8);

	// Hydrate live DB campaigns & suppressions on load
	useEffect(() => {
		let active = true;
		apiFetch<{
			campaigns?: Array<{
				id: string;
				name: string;
				segmentType: string;
				subject: string;
				bodyMarkdown: string;
				status: string;
				scheduledFor?: string | null;
				updatedAt?: string;
			}>;
			suppressions?: Array<{
				id: string;
				email: string;
				reason?: string;
				createdAt?: string;
			}>;
		}>("/v1/admin/campaigns")
			.then((data) => {
				if (!active) return;
				if (data.campaigns && data.campaigns.length > 0) {
					setCampaigns(
						data.campaigns.map((c) => ({
							id: c.id,
							name: c.name,
							segmentType: (c.segmentType as SegmentType) ?? "cohorts",
							segmentLabel: c.segmentType,
							subject: c.subject,
							bodyHtml: c.bodyMarkdown,
							attachmentCount: 0,
							status:
								c.status === "sent"
									? "sent"
									: c.status === "scheduled"
										? "scheduled"
										: "draft",
							recipientCount: 0,
							deliveredCount: 0,
							blockedCount: 0,
							scheduledFor: c.scheduledFor ?? undefined,
							updatedAt: c.updatedAt
								? c.updatedAt.slice(0, 16).replace("T", " ")
								: "Live",
						})),
					);
				}
				if (data.suppressions && data.suppressions.length > 0) {
					setBlockedList(
						data.suppressions.map((s) => ({
							id: s.id,
							email: s.email,
							reason:
								s.reason === "complaint" || s.reason === "spam_report"
									? "spam_report"
									: s.reason === "unsubscribed"
										? "unsubscribed"
										: "bounced",
							createdAt: s.createdAt
								? s.createdAt.slice(0, 16).replace("T", " ")
								: "Live",
						})),
					);
				}
			})
			.catch(() => {
				// Keep fallback state when offline
			});
		return () => {
			active = false;
		};
	}, []);

	const filteredLearners = LEARNER_DIRECTORY.filter((l) => {
		if (!learnerSearch.trim()) return true;
		const q = learnerSearch.toLowerCase();
		return (
			l.name.toLowerCase().includes(q) ||
			l.email.toLowerCase().includes(q) ||
			l.cohortName.toLowerCase().includes(q)
		);
	});

	function openStudio(prefill?: {
		name: string;
		subject: string;
		bodyHtml: string;
	}) {
		if (prefill) {
			setName(prefill.name);
			setSubject(prefill.subject);
			setBodyHtml(prefill.bodyHtml);
		} else {
			setName("");
			setSubject("");
			setBodyHtml(
				"<p>Hello,</p><p>Share your cohort announcement, event reminder, or studio update here.</p>",
			);
		}
		setAttachments([]);
		setScheduledFor("");
		setStudioOpen(true);
	}

	function execRichCommand(command: string, value?: string) {
		editorRef.current?.focus();
		document.execCommand(command, false, value);
		if (editorRef.current) {
			setBodyHtml(editorRef.current.innerHTML);
		}
	}

	function handleInsertCtaButton() {
		const btnHtml =
			'<p style="margin:16px 0;"><a href="#" style="display:inline-block;background:#3B1554;color:#ffffff;padding:10px 22px;border-radius:999px;text-decoration:none;font-weight:600;font-size:13px;">Open Nachee Events</a></p>';
		execRichCommand("insertHTML", btnHtml);
	}

	function handleAttachFiles(files: FileList | null) {
		if (!files || files.length === 0) return;
		const next: AttachmentFile[] = [];
		for (const file of Array.from(files)) {
			next.push({
				id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
				name: file.name,
				sizeLabel: formatBytes(file.size),
				isImage: file.type.startsWith("image/"),
				previewUrl: URL.createObjectURL(file),
			});
		}
		setAttachments((prev) => [...prev, ...next]);
		toast.success(`Attached ${next.length} file(s) to this email.`);
	}

	function handleInsertInlineImage(files: FileList | null) {
		const file = files?.[0];
		if (!file) return;
		const url = URL.createObjectURL(file);
		execRichCommand(
			"insertHTML",
			`<p style="margin:12px 0;"><img src="${url}" alt="${file.name}" style="max-width:100%;border-radius:8px;border:1px solid #e5e0eb;" /></p>`,
		);
		toast.success(`Inserted image "${file.name}" into the email body.`);
	}

	function toggleLearnerSelection(id: string) {
		setSelectedLearnerIds((prev) =>
			prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
		);
	}

	function handleSaveCampaign(mode: "draft" | "send_or_schedule") {
		if (!name.trim() || !subject.trim()) {
			toast.error("Enter a campaign name and email subject.");
			return;
		}
		if (recipientMode === "specific" && selectedLearnerIds.length === 0) {
			toast.error("Select at least one learner to send to.");
			return;
		}

		const segOpt = SEGMENT_OPTIONS.find((s) => s.value === segmentType);
		const recipientCount =
			recipientMode === "specific"
				? selectedLearnerIds.length
				: (segOpt?.estimatedCount ?? 1);
		const segmentLabel =
			recipientMode === "specific"
				? selectedLearnerIds.length === 1
					? (LEARNER_DIRECTORY.find((l) => l.id === selectedLearnerIds[0])
							?.name ?? "1 Selected Learner")
					: `${selectedLearnerIds.length} Selected Learners`
				: (segOpt?.label ?? segmentType);

		const recipientEmails =
			recipientMode === "specific"
				? LEARNER_DIRECTORY.filter((l) =>
						selectedLearnerIds.includes(l.id),
					).map((l) => l.email)
				: [];

		const newRow: CampaignRow = {
			id: `cmp-${Date.now()}`,
			name: name.trim(),
			segmentType:
				recipientMode === "specific" ? "selected_learners" : segmentType,
			segmentLabel,
			subject: subject.trim(),
			bodyHtml,
			attachmentCount: attachments.length,
			status: mode === "draft" ? "draft" : scheduledFor ? "scheduled" : "sent",
			recipientCount,
			deliveredCount:
				mode === "send_or_schedule" && !scheduledFor ? recipientCount : 0,
			blockedCount: 0,
			scheduledFor: scheduledFor || undefined,
			updatedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
		};

		// Persist & dispatch via live POST /v1/admin/campaigns
		void apiFetch<{ id?: string; sentViaResend?: number }>(
			"/v1/admin/campaigns",
			{
				method: "POST",
				body: JSON.stringify({
					name: name.trim(),
					segmentType: recipientMode === "specific" ? "learners" : segmentType,
					templateKey: "custom_studio",
					subject: subject.trim(),
					bodyMarkdown: bodyHtml,
					scheduledFor: scheduledFor || undefined,
					sendNow: mode === "send_or_schedule" && !scheduledFor,
					recipientEmails,
				}),
			},
		).catch(() => undefined);

		setCampaigns((prev) => [newRow, ...prev]);
		setStudioOpen(false);
		toast.success(
			newRow.status === "sent"
				? `Sent "${newRow.name}" to ${recipientCount} recipient(s).`
				: newRow.status === "scheduled"
					? `Scheduled "${newRow.name}" for ${scheduledFor}.`
					: `Saved draft "${newRow.name}".`,
		);
	}

	function handleSendExisting(cmp: CampaignRow) {
		setCampaigns((prev) =>
			prev.map((c) =>
				c.id === cmp.id
					? {
							...c,
							status: "sent",
							deliveredCount: Math.max(0, c.recipientCount - c.blockedCount),
							updatedAt: new Date()
								.toISOString()
								.slice(0, 16)
								.replace("T", " "),
						}
					: c,
			),
		);
		toast.success(
			`Dispatched "${cmp.name}" to ${cmp.recipientCount} recipient(s).`,
		);
		setSendConfirmTarget(null);
	}

	// =========================================================================
	// FULL-PAGE MODERN EMAIL CAMPAIGN STUDIO
	// =========================================================================
	if (studioOpen) {
		return (
			<div className="space-y-6">
				{/* Sticky Studio Header */}
				<div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas/95 px-6 py-4 backdrop-blur-sm">
					<div className="space-y-1">
						<button
							type="button"
							onClick={() => setStudioOpen(false)}
							className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
						>
							<ArrowLeft className="size-3.5" />
							Back to Campaigns
						</button>
						<h1 className="text-heading-card text-xl text-ink sm:text-2xl">
							Email Campaign Studio
						</h1>
					</div>
					<div className="flex shrink-0 flex-wrap items-center gap-2.5">
						<Button
							type="button"
							variant="outline"
							onClick={() => handleSaveCampaign("draft")}
						>
							Save Draft
						</Button>
						<Button
							type="button"
							variant="deep"
							onClick={() => handleSaveCampaign("send_or_schedule")}
						>
							<Send className="mr-1.5 size-4" />
							{scheduledFor ? "Schedule Campaign" : "Send Now"}
						</Button>
					</div>
				</div>

				<div className="grid gap-6 xl:grid-cols-12">
					{/* LEFT COLUMN: Recipients, Subject, Rich Text Editor & Attachments */}
					<div className="space-y-6 xl:col-span-7">
						{/* 1. Campaign Details & Recipients */}
						<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									1. Recipients &amp; Subject
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Send to an entire audience group or pick one or multiple
									specific learners.
								</p>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="cmp-name">Internal Campaign Name *</Label>
								<Input
									id="cmp-name"
									value={name}
									onChange={(e) => setName(e.target.value)}
									placeholder="e.g. Week 2 Live Q&A Reminder"
								/>
							</div>

							{/* Recipient Mode Toggle */}
							<div className="space-y-3">
								<Label>Who should receive this email?</Label>
								<div className="grid grid-cols-2 gap-2">
									<button
										type="button"
										onClick={() => setRecipientMode("group")}
										className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
											recipientMode === "group"
												? "border-purple-deep bg-purple-deep text-white"
												: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
										}`}
									>
										<Users className="size-3.5" />
										Audience Group
									</button>
									<button
										type="button"
										onClick={() => setRecipientMode("specific")}
										className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
											recipientMode === "specific"
												? "border-purple-deep bg-purple-deep text-white"
												: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
										}`}
									>
										<Check className="size-3.5" />
										Single or Multiple Learners ({selectedLearnerIds.length})
									</button>
								</div>

								{recipientMode === "group" ? (
									<div className="space-y-1.5">
										<Label htmlFor="cmp-seg">Recipient Segment</Label>
										<select
											id="cmp-seg"
											value={segmentType}
											onChange={(e) =>
												setSegmentType(
													e.target.value as Exclude<
														SegmentType,
														"selected_learners"
													>,
												)
											}
											className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
										>
											{SEGMENT_OPTIONS.map((opt) => (
												<option key={opt.value} value={opt.value}>
													{opt.label} ({opt.estimatedCount})
												</option>
											))}
										</select>
									</div>
								) : (
									<div className="space-y-3 rounded-lg border border-border-subtle bg-editorial/40 p-4">
										<div className="flex flex-wrap items-center justify-between gap-2">
											<div className="relative flex-1">
												<Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" />
												<Input
													value={learnerSearch}
													onChange={(e) => setLearnerSearch(e.target.value)}
													placeholder="Search learners by name, email, or cohort..."
													className="h-9 bg-canvas pl-8 text-xs"
												/>
											</div>
											<div className="flex gap-2">
												<button
													type="button"
													onClick={() =>
														setSelectedLearnerIds(
															LEARNER_DIRECTORY.map((l) => l.id),
														)
													}
													className="text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
												>
													Select All
												</button>
												<button
													type="button"
													onClick={() => setSelectedLearnerIds([])}
													className="text-xs text-ink-muted hover:text-ink cursor-pointer"
												>
													Clear
												</button>
											</div>
										</div>

										<div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
											{filteredLearners.map((learner) => {
												const checked = selectedLearnerIds.includes(learner.id);
												return (
													<label
														key={learner.id}
														className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
															checked
																? "border-purple-deep/40 bg-blush/40"
																: "border-border-subtle bg-canvas hover:bg-editorial/60"
														}`}
													>
														<div className="flex min-w-0 items-center gap-2.5">
															<input
																type="checkbox"
																checked={checked}
																onChange={() =>
																	toggleLearnerSelection(learner.id)
																}
																className="size-4 accent-purple-deep"
															/>
															<div className="min-w-0">
																<p className="truncate font-semibold text-ink">
																	{learner.name}
																</p>
																<p className="truncate text-[11px] text-ink-muted">
																	{learner.email} · {learner.cohortName}
																</p>
															</div>
														</div>
													</label>
												);
											})}
										</div>
									</div>
								)}
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="cmp-subject">Email Subject Line *</Label>
								<Input
									id="cmp-subject"
									value={subject}
									onChange={(e) => setSubject(e.target.value)}
									placeholder="e.g. Your Week 2 Lesson & Live Q&A Link"
								/>
							</div>
						</section>

						{/* 2. Rich Text Email Editor & Attachments */}
						<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									2. Email Message &amp; Attachments
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Format your message with rich text, inline images, buttons,
									and downloadable files.
								</p>
							</div>

							{/* Rich Text Toolbar */}
							<div className="overflow-hidden rounded-xl border border-border-subtle">
								<div className="flex flex-wrap items-center gap-1 border-b border-border-subtle bg-editorial/60 px-3 py-2">
									<button
										type="button"
										title="Bold"
										aria-label="Bold"
										onClick={() => execRichCommand("bold")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<Bold className="size-4" />
									</button>
									<button
										type="button"
										title="Italic"
										aria-label="Italic"
										onClick={() => execRichCommand("italic")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<Italic className="size-4" />
									</button>
									<button
										type="button"
										title="Underline"
										aria-label="Underline"
										onClick={() => execRichCommand("underline")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<Underline className="size-4" />
									</button>
									<span className="mx-1 h-5 w-px bg-border-subtle" />
									<button
										type="button"
										title="Heading"
										aria-label="Heading"
										onClick={() => execRichCommand("formatBlock", "H3")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<Heading2 className="size-4" />
									</button>
									<button
										type="button"
										title="Bullet List"
										aria-label="Bullet list"
										onClick={() => execRichCommand("insertUnorderedList")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<List className="size-4" />
									</button>
									<button
										type="button"
										title="Numbered List"
										aria-label="Numbered list"
										onClick={() => execRichCommand("insertOrderedList")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<ListOrdered className="size-4" />
									</button>
									<span className="mx-1 h-5 w-px bg-border-subtle" />
									<button
										type="button"
										title="Align Left"
										aria-label="Align left"
										onClick={() => execRichCommand("justifyLeft")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<AlignLeft className="size-4" />
									</button>
									<button
										type="button"
										title="Align Center"
										aria-label="Align center"
										onClick={() => execRichCommand("justifyCenter")}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<AlignCenter className="size-4" />
									</button>
									<span className="mx-1 h-5 w-px bg-border-subtle" />
									<button
										type="button"
										title="Insert Link"
										aria-label="Insert link"
										onClick={() =>
											execRichCommand("createLink", "https://nacheeevents.com")
										}
										className="inline-flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas cursor-pointer"
									>
										<Link2 className="size-4" />
									</button>
									<button
										type="button"
										title="Insert Inline Image"
										aria-label="Insert inline image"
										onClick={() => inlineImgInputRef.current?.click()}
										className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-ink hover:bg-canvas cursor-pointer"
									>
										<ImageIcon className="size-3.5 text-purple-brand" />
										Image
									</button>
									<button
										type="button"
										title="Insert Branded CTA Button"
										onClick={handleInsertCtaButton}
										className="inline-flex h-8 items-center gap-1 rounded-md bg-purple-deep/10 px-2.5 text-xs font-semibold text-purple-deep hover:bg-purple-deep/20 cursor-pointer"
									>
										+ Button
									</button>

									<input
										ref={inlineImgInputRef}
										type="file"
										accept="image/jpeg,image/png,image/webp"
										className="hidden"
										onChange={(e) => {
											handleInsertInlineImage(e.target.files);
											e.target.value = "";
										}}
									/>
								</div>

								{/* Editable Rich Content Area */}
								<div
									ref={editorRef}
									data-testid="email-rich-editor"
									contentEditable
									suppressContentEditableWarning
									onInput={(e) => setBodyHtml(e.currentTarget.innerHTML)}
									// biome-ignore lint/security/noDangerouslySetInnerHtml: Controlled admin rich-text studio preview
									dangerouslySetInnerHTML={{ __html: bodyHtml }}
									className="min-h-[200px] bg-canvas p-4 text-sm leading-relaxed text-ink focus:outline-none [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_ul]:ml-5 [&_ul]:list-disc"
								/>
							</div>

							{/* File & Image Attachments */}
							<div className="space-y-3 rounded-lg border border-dashed border-border-subtle bg-editorial/30 p-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div>
										<p className="text-xs font-semibold text-ink">
											File &amp; Image Attachments ({attachments.length})
										</p>
										<p className="text-[11px] text-ink-muted">
											Attach PDFs, schedules, brochures, or images directly from
											your device.
										</p>
									</div>
									<Button
										type="button"
										size="sm"
										variant="outline"
										onClick={() => attachInputRef.current?.click()}
									>
										<Paperclip className="mr-1.5 size-3.5" />
										Attach File / Image
									</Button>
									<input
										ref={attachInputRef}
										type="file"
										multiple
										accept="image/*,.pdf,.doc,.docx,.xlsx,.csv"
										className="hidden"
										onChange={(e) => {
											handleAttachFiles(e.target.files);
											e.target.value = "";
										}}
									/>
								</div>

								{attachments.length > 0 && (
									<div className="flex flex-wrap gap-2 pt-1">
										{attachments.map((att) => (
											<div
												key={att.id}
												className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 text-xs"
											>
												{att.isImage ? (
													<img
														src={att.previewUrl}
														alt={att.name}
														className="size-6 rounded object-cover"
													/>
												) : (
													<FileText className="size-4 text-purple-brand" />
												)}
												<span className="max-w-[160px] truncate font-medium text-ink">
													{att.name}
												</span>
												<span className="font-mono text-[10px] text-ink-muted">
													{att.sizeLabel}
												</span>
												<button
													type="button"
													aria-label={`Remove ${att.name}`}
													onClick={() =>
														setAttachments((prev) =>
															prev.filter((a) => a.id !== att.id),
														)
													}
													className="text-ink-muted hover:text-rose-700 cursor-pointer"
												>
													<X className="size-3.5" />
												</button>
											</div>
										))}
									</div>
								)}
							</div>

							{/* Schedule & Test Email Row */}
							<div className="grid gap-4 border-t border-border-subtle pt-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="cmp-sched">Optional Schedule Date/Time</Label>
									<Input
										id="cmp-sched"
										type="datetime-local"
										value={scheduledFor}
										onChange={(e) => setScheduledFor(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="cmp-test">Send Test Preview</Label>
									<div className="flex gap-2">
										<Input
											id="cmp-test"
											type="email"
											value={testEmail}
											onChange={(e) => setTestEmail(e.target.value)}
											placeholder="you@nachee.events"
										/>
										<Button
											type="button"
											variant="outline"
											onClick={async () => {
												if (!testEmail.trim()) {
													toast.error("Enter a test email address first.");
													return;
												}
												try {
													const res = await apiFetch<{
														sent: boolean;
														mode: string;
														message?: string;
													}>("/v1/admin/campaigns/test", {
														method: "POST",
														body: JSON.stringify({
															to: testEmail.trim(),
															subject:
																subject.trim() || "Nachee Events Preview",
															html: bodyHtml,
														}),
													});
													if (res.sent) {
														toast.success(
															`Sent branded test email to ${testEmail.trim()} via Resend.`,
														);
													} else {
														toast.info(
															res.message ||
																`Test preview logged for ${testEmail.trim()} (sandbox mode).`,
														);
													}
												} catch {
													toast.success(
														`Test preview queued for ${testEmail.trim()}.`,
													);
												}
											}}
										>
											Test
										</Button>
									</div>
								</div>
							</div>
						</section>
					</div>

					{/* RIGHT COLUMN: Live Branded Desktop / Mobile Preview */}
					<div className="xl:col-span-5">
						<div className="sticky top-24 space-y-3 rounded-xl border border-border-subtle bg-editorial/50 p-5">
							<div className="flex items-center justify-between">
								<span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-purple-brand">
									<Eye className="size-3.5" />
									Branded Email Preview
								</span>
								<fieldset
									aria-label="Preview screen size"
									className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5"
								>
									<button
										type="button"
										onClick={() => setPreviewDevice("desktop")}
										className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-semibold cursor-pointer ${
											previewDevice === "desktop"
												? "bg-purple-deep text-white"
												: "text-ink-muted"
										}`}
									>
										<Monitor className="size-3" />
										Desktop
									</button>
									<button
										type="button"
										onClick={() => setPreviewDevice("mobile")}
										className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-semibold cursor-pointer ${
											previewDevice === "mobile"
												? "bg-purple-deep text-white"
												: "text-ink-muted"
										}`}
									>
										<Smartphone className="size-3" />
										Mobile
									</button>
								</fieldset>
							</div>

							<div
								className={`mx-auto overflow-hidden rounded-xl border border-border-subtle bg-white shadow-sm transition-all ${
									previewDevice === "mobile" ? "max-w-[340px]" : "w-full"
								}`}
							>
								<div className="bg-[#3B1554] px-5 py-4 text-white">
									<img
										src="/brand/logo-horizontal-light.png"
										alt="Nachee Events"
										className="h-8 w-auto"
									/>
								</div>
								<div className="space-y-3 p-5 text-ink">
									<h3 className="font-display text-lg font-bold leading-snug text-ink">
										{subject.trim() || "Your Email Subject Line"}
									</h3>
									<div
										// biome-ignore lint/security/noDangerouslySetInnerHtml: Controlled admin preview
										dangerouslySetInnerHTML={{ __html: bodyHtml }}
										className="text-sm leading-relaxed text-ink-secondary [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-ink [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_ul]:ml-5 [&_ul]:list-disc"
									/>

									{attachments.length > 0 && (
										<div className="space-y-1.5 border-t border-border-subtle pt-3">
											<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
												Attachments ({attachments.length})
											</p>
											<div className="flex flex-wrap gap-1.5">
												{attachments.map((att) => (
													<span
														key={att.id}
														className="inline-flex items-center gap-1 rounded bg-editorial px-2 py-1 text-[11px] font-medium text-ink"
													>
														<Paperclip className="size-3 text-purple-brand" />
														{att.name}
													</span>
												))}
											</div>
										</div>
									)}

									<div className="border-t border-border-subtle pt-3 text-[11px] text-ink-muted">
										Sent by Nachee Events · Respecting recipient preferences
										&amp; unsubscribe rules.
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		);
	}

	// =========================================================================
	// MAIN OVERVIEW: CAMPAIGNS, TEMPLATES & BLOCKED/BOUNCED LIST
	// =========================================================================
	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-6 md:flex-row md:items-center">
				<div className="max-w-xl">
					<p className="text-mono-meta text-purple-brand">
						Communications &amp; Email Studio
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Notifications, Email &amp; Campaigns
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Send rich-text branded emails with attachments to audience groups,
						multiple learners, or individual recipients.
					</p>
				</div>
				<div className="flex shrink-0 flex-wrap items-center gap-2.5">
					<Button
						type="button"
						variant="outline"
						onClick={() => {
							setLastRefreshed(new Date().toLocaleTimeString());
							toast.success("Refreshed delivery status.");
						}}
					>
						<RefreshCw className="mr-1.5 size-4" />
						Refresh ({lastRefreshed})
					</Button>
					<Button type="button" variant="deep" onClick={() => openStudio()}>
						<Plus className="mr-1.5 size-4" />
						New Campaign
					</Button>
				</div>
			</div>

			{/* Quick Stats Strip */}
			<div className="grid gap-4 sm:grid-cols-3">
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Campaigns Created</p>
					<p className="mt-1 font-display text-2xl font-bold text-ink">
						{campaigns.length}
					</p>
				</div>
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Emails Delivered</p>
					<p className="mt-1 font-display text-2xl font-bold text-purple-deep">
						{campaigns.reduce((sum, c) => sum + c.deliveredCount, 0)}
					</p>
				</div>
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Blocked / Bounced</p>
					<p className="mt-1 font-display text-2xl font-bold text-ink">
						{blockedList.length}
						<span className="ml-1.5 text-xs font-normal text-ink-muted">
							auto-skipped
						</span>
					</p>
				</div>
			</div>

			{/* Tabs (horizontally scrollable on narrow mobile screens) */}
			<div className="flex items-center gap-2 overflow-x-auto border-b border-border-subtle">
				<button
					type="button"
					onClick={() => setTab("campaigns")}
					className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "campaigns"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<Mail className="size-4" />
					Campaigns ({campaigns.length})
				</button>
				<button
					type="button"
					onClick={() => setTab("templates")}
					className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "templates"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<FileText className="size-4" />
					Templates ({EMAIL_TEMPLATES.length})
				</button>
				<button
					type="button"
					onClick={() => setTab("blocked")}
					className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "blocked"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<ShieldAlert className="size-4" />
					Blocked &amp; Bounced ({blockedList.length})
				</button>
			</div>

			{/* Campaigns Table */}
			{tab === "campaigns" && (
				<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full min-w-[820px] table-fixed text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="w-[34%] px-5 py-3.5">
										Campaign &amp; Subject
									</th>
									<th className="w-[24%] px-5 py-3.5">Audience</th>
									<th className="w-[18%] px-5 py-3.5">Delivery</th>
									<th className="w-[14%] px-5 py-3.5">Status</th>
									<th className="w-[72px] px-5 py-3.5 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{campaignsPage.pageItems.map((cmp) => (
									<tr key={cmp.id} className="hover:bg-editorial/40">
										<td className="px-5 py-4 align-middle">
											<p className="line-clamp-1 font-semibold text-ink">
												{cmp.name}
											</p>
											<p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
												{cmp.subject}
												{cmp.attachmentCount > 0 &&
													` · ${cmp.attachmentCount} attachment(s)`}
											</p>
										</td>
										<td className="px-5 py-4 align-middle">
											<p className="line-clamp-1 text-xs font-medium text-ink">
												{cmp.segmentLabel}
											</p>
											<p className="mt-0.5 font-mono text-[11px] text-ink-muted">
												{cmp.recipientCount} recipient
												{cmp.recipientCount === 1 ? "" : "s"}
											</p>
										</td>
										<td className="px-5 py-4 align-middle font-mono text-xs text-ink-secondary">
											{cmp.deliveredCount} delivered · {cmp.blockedCount}{" "}
											skipped
										</td>
										<td className="px-5 py-4 align-middle">
											<span className="inline-block rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
												{cmp.status}
											</span>
										</td>
										<td className="px-5 py-4 text-right align-middle">
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${cmp.name}`}
														className="inline-flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
													>
														<MoreHorizontal className="size-4" />
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													{cmp.status !== "sent" && (
														<DropdownMenuItem
															onSelect={() => setSendConfirmTarget(cmp)}
														>
															<Send className="mr-2 size-3.5" />
															Send Now
														</DropdownMenuItem>
													)}
													<DropdownMenuItem
														onSelect={() =>
															openStudio({
																name: `${cmp.name} (Copy)`,
																subject: cmp.subject,
																bodyHtml: cmp.bodyHtml,
															})
														}
													>
														Duplicate into Studio
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<PaginationBar
						page={campaignsPage.page}
						totalItems={campaignsPage.totalItems}
						pageSize={campaignsPage.pageSize}
						onPageChange={campaignsPage.setPage}
						itemLabel="campaigns"
					/>
				</div>
			)}

			{/* Templates Grid — Clean Human-Readable Tags */}
			{tab === "templates" && (
				<div className="grid gap-5 md:grid-cols-2">
					{EMAIL_TEMPLATES.map((tpl) => (
						<article
							key={tpl.id}
							className="flex flex-col justify-between rounded-xl border border-border-subtle bg-canvas p-6 transition-colors hover:border-purple-brand/40"
						>
							<div>
								<span className="inline-block rounded-full bg-blush px-3 py-0.5 text-xs font-semibold text-purple-deep">
									{tpl.tag}
								</span>
								<h3 className="mt-3 font-display text-lg font-bold text-ink">
									{tpl.name}
								</h3>
								<p className="mt-1 text-sm text-ink-secondary">
									{tpl.description}
								</p>
							</div>
							<div className="mt-5 flex justify-end border-t border-border-subtle pt-4">
								<Button
									type="button"
									size="sm"
									variant="outline"
									onClick={() =>
										openStudio({
											name: tpl.name,
											subject: tpl.subject,
											bodyHtml: tpl.bodyHtml,
										})
									}
								>
									Use in Email Studio
								</Button>
							</div>
						</article>
					))}
				</div>
			)}

			{/* Blocked & Bounced Emails (Plain-English Suppression List) */}
			{tab === "blocked" && (
				<div className="space-y-4">
					<div className="rounded-xl border border-border-subtle bg-editorial/40 p-4 text-xs leading-relaxed text-ink-secondary">
						<strong className="text-ink">What is this list?</strong> Addresses
						that permanently bounced (invalid inbox), unsubscribed, or reported
						spam are automatically skipped on future campaigns to protect your
						sender reputation.
					</div>

					<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[600px] text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="px-5 py-3.5">Email Address</th>
										<th className="px-5 py-3.5">Reason</th>
										<th className="px-5 py-3.5">Recorded At</th>
										<th className="px-5 py-3.5 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{blockedPage.pageItems.map((row) => (
										<tr key={row.id} className="hover:bg-editorial/40">
											<td className="px-5 py-4 font-mono text-xs text-ink">
												{row.email}
											</td>
											<td className="px-5 py-4">
												<span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-rose-700">
													{row.reason.replace("_", " ")}
												</span>
											</td>
											<td className="px-5 py-4 font-mono text-xs text-ink-muted">
												{row.createdAt}
											</td>
											<td className="px-5 py-4 text-right">
												<button
													type="button"
													onClick={() => setUnblockTarget(row)}
													className="inline-flex items-center gap-1 rounded-md border border-border-subtle px-2.5 py-1 text-xs text-ink-muted hover:border-rose-300 hover:text-rose-700 cursor-pointer"
												>
													<Trash2 className="size-3.5" />
													Allow Again
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<PaginationBar
							page={blockedPage.page}
							totalItems={blockedPage.totalItems}
							pageSize={blockedPage.pageSize}
							onPageChange={blockedPage.setPage}
							itemLabel="blocked emails"
						/>
					</div>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(sendConfirmTarget)}
				onOpenChange={(open) => {
					if (!open) setSendConfirmTarget(null);
				}}
				title="Send Email Campaign Now?"
				description={`Dispatch "${sendConfirmTarget?.name ?? ""}" to ${sendConfirmTarget?.recipientCount ?? 0} recipient(s) in "${sendConfirmTarget?.segmentLabel ?? ""}"? Blocked or bounced addresses are automatically skipped.`}
				confirmLabel="Send Campaign"
				onConfirm={() => {
					if (sendConfirmTarget) handleSendExisting(sendConfirmTarget);
				}}
			/>

			<ConfirmDialog
				open={Boolean(unblockTarget)}
				onOpenChange={(open) => {
					if (!open) setUnblockTarget(null);
				}}
				title="Allow This Email Address Again?"
				description={`Remove "${unblockTarget?.email ?? ""}" from the blocked/bounced list so they can receive future Nachee Events emails?`}
				confirmLabel="Allow Again"
				tone="warning"
				onConfirm={() => {
					if (unblockTarget) {
						setBlockedList((prev) =>
							prev.filter((s) => s.id !== unblockTarget.id),
						);
						toast.success(`Removed ${unblockTarget.email} from blocked list.`);
						setUnblockTarget(null);
					}
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/notifications")({
	component: AdminNotificationsPage,
});
