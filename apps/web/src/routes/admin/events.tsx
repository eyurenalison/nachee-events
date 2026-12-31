import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	Input,
	Label,
	MediaUploadField,
	PaginationBar,
	Textarea,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowLeft,
	ArrowUp,
	Calendar,
	CheckCircle2,
	ClipboardList,
	Download,
	Eye,
	Lock,
	MoreHorizontal,
	Plus,
	Save,
	Trash2,
	Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import { apiFetch } from "@/lib/api";
import {
	type EventFormFieldItem,
	type EventRegistrationItem,
	type SpecialEventItem,
	SYSTEM_EVENT_FIELDS,
	useEventsStore,
} from "@/stores/events-store";

const DISALLOWED_PATTERNS = [/card/i, /cvv/i, /bvn/i, /password/i, /<script/i];

function AdminEventsPage() {
	const {
		events,
		registrations,
		createEvent,
		updateEvent,
		updateEventStatus,
		checkInRegistration,
	} = useEventsStore();

	const [tab, setTab] = useState<"events" | "registrations">("events");
	const [editorOpen, setEditorOpen] = useState(false);
	const [editingEventId, setEditingEventId] = useState<string | null>(null);
	const [editorStep, setEditorStep] = useState<"details" | "form">("details");

	const [viewRegTarget, setViewRegTarget] =
		useState<EventRegistrationItem | null>(null);
	const [closeEventTarget, setCloseEventTarget] =
		useState<SpecialEventItem | null>(null);

	// Unified Event Details state
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("Masterclass");
	const [mode, setMode] = useState<"in_person" | "virtual" | "hybrid">(
		"in_person",
	);
	const [eventDateLabel, setEventDateLabel] = useState("");
	const [venueLocation, setVenueLocation] = useState("");
	const [privateVirtualUrl, setPrivateVirtualUrl] = useState("");
	const [capacity, setCapacity] = useState("40");
	const [isFree, setIsFree] = useState(true);
	const [priceNaira, setPriceNaira] = useState("25000");
	const [summary, setSummary] = useState("");
	const [coverUrl, setCoverUrl] = useState("");

	// Unified Event Registration Form state (lives directly inside the event editor!)
	const [draftFields, setDraftFields] = useState<EventFormFieldItem[]>([
		...SYSTEM_EVENT_FIELDS,
	]);
	const [newFieldLabel, setNewFieldLabel] = useState("");
	const [newFieldType, setNewFieldType] =
		useState<EventFormFieldItem["type"]>("short_text");
	const [newFieldRequired, setNewFieldRequired] = useState(false);
	const [newFieldOptions, setNewFieldOptions] = useState("");

	const eventsPage = usePagination(events, 10);
	const regsPage = usePagination(registrations, 10);

	// Hydrate live events from GET /v1/admin/events on load
	useEffect(() => {
		let active = true;
		apiFetch<{
			events?: Array<{
				id: string;
				slug: string;
				title: string;
				category?: string | null;
				mode?: "in_person" | "virtual" | "hybrid";
				eventDateLabel?: string | null;
				venueLocation?: string | null;
				capacity?: number | null;
				isFree?: boolean;
				priceMinor?: number | null;
				summary?: string | null;
				coverImageUrl?: string | null;
				status?: "draft" | "published" | "closed";
			}>;
		}>("/v1/admin/events")
			.then((data) => {
				if (!active || !data.events?.length) return;
				const existingIds = new Set(events.map((e) => e.id));
				const existingSlugs = new Set(events.map((e) => e.slug));
				for (const row of data.events) {
					if (existingIds.has(row.id) || existingSlugs.has(row.slug)) continue;
					createEvent({
						title: row.title,
						slug: row.slug,
						category: row.category || "Masterclass",
						mode: row.mode || "in_person",
						eventDateLabel: row.eventDateLabel || "Upcoming",
						venueLocation: row.venueLocation || "Nachee Studio",
						capacity: row.capacity ?? 40,
						isFree: row.isFree ?? true,
						priceMinor: row.priceMinor ?? 0,
						currency: "NGN",
						summary: row.summary || "",
						description: row.summary || "",
						coverImageUrl:
							row.coverImageUrl || "/images/hero-luxury-bright.jpg",
						status: row.status === "draft" ? "draft" : "published",
						formFields: [...SYSTEM_EVENT_FIELDS],
					});
				}
			})
			.catch(() => {
				// Keep local events when offline
			});
		return () => {
			active = false;
		};
	}, [createEvent, events]);

	const editingEvent = editingEventId
		? (events.find((e) => e.id === editingEventId) ?? null)
		: null;

	function openNewEventEditor() {
		setEditingEventId(null);
		setTitle("");
		setCategory("Masterclass");
		setMode("in_person");
		setEventDateLabel("");
		setVenueLocation("");
		setPrivateVirtualUrl("");
		setCapacity("40");
		setIsFree(true);
		setPriceNaira("25000");
		setSummary("");
		setCoverUrl("");
		setDraftFields([...SYSTEM_EVENT_FIELDS]);
		setEditorStep("details");
		setEditorOpen(true);
	}

	function openExistingEventEditor(
		evt: SpecialEventItem,
		initialStep: "details" | "form" = "details",
	) {
		setEditingEventId(evt.id);
		setTitle(evt.title);
		setCategory(evt.category);
		setMode(evt.mode);
		setEventDateLabel(evt.eventDateLabel);
		setVenueLocation(evt.venueLocation);
		setPrivateVirtualUrl(evt.privateVirtualUrl ?? "");
		setCapacity(String(evt.capacity));
		setIsFree(evt.isFree);
		setPriceNaira(String(Math.round(evt.priceMinor / 100)));
		setSummary(evt.summary);
		setCoverUrl(evt.coverImageUrl);
		setDraftFields([...evt.formFields]);
		setEditorStep(initialStep);
		setEditorOpen(true);
	}

	function handleAddCustomField() {
		if (!newFieldLabel.trim()) {
			toast.error("Enter a question label first.");
			return;
		}
		if (DISALLOWED_PATTERNS.some((rx) => rx.test(newFieldLabel))) {
			toast.error(
				"Sensitive payment/credential fields or HTML tags are not allowed.",
			);
			return;
		}
		const key = newFieldLabel
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "_")
			.replace(/^_|_$/g, "");
		const options =
			newFieldType === "select"
				? newFieldOptions
						.split(",")
						.map((o) => o.trim())
						.filter(Boolean)
				: undefined;

		setDraftFields((prev) => [
			...prev,
			{
				id: `cf-${Date.now()}`,
				key: key || `field_${Date.now()}`,
				label: newFieldLabel.trim(),
				type: newFieldType,
				required: newFieldRequired,
				options,
			},
		]);
		setNewFieldLabel("");
		setNewFieldRequired(false);
		setNewFieldOptions("");
		toast.success("Question added to registration form.");
	}

	function moveField(idx: number, delta: -1 | 1) {
		const target = idx + delta;
		if (target < 0 || target >= draftFields.length) return;
		const next = [...draftFields];
		const [item] = next.splice(idx, 1);
		if (item) next.splice(target, 0, item);
		setDraftFields(next);
	}

	async function handleSaveEventAndForm() {
		if (!title.trim() || !eventDateLabel.trim()) {
			setEditorStep("details");
			toast.error("Please fill in the Event Title and Date & Time.");
			return;
		}

		const priceMinor = isFree
			? 0
			: Math.max(0, Math.round((Number(priceNaira) || 0) * 100));

		if (editingEvent) {
			const nextVer = updateEvent(
				editingEvent.id,
				{
					title: title.trim(),
					category,
					mode,
					eventDateLabel: eventDateLabel.trim(),
					venueLocation:
						venueLocation.trim() ||
						(mode === "virtual" ? "Private Virtual Session" : "Nachee Studio"),
					privateVirtualUrl: privateVirtualUrl.trim() || undefined,
					capacity: Math.max(1, Number(capacity) || 40),
					isFree,
					priceMinor,
					summary: summary.trim(),
					description: summary.trim(),
					coverImageUrl: coverUrl || editingEvent.coverImageUrl,
				},
				draftFields,
			);

			try {
				await apiFetch(`/v1/admin/events/${editingEvent.id}/form-versions`, {
					method: "POST",
					body: JSON.stringify({ fields: draftFields }),
				});
			} catch {
				// Local store synced
			}

			setEditorOpen(false);
			toast.success(`Saved "${title.trim()}" (Registration Form v${nextVer}).`);
			return;
		}

		const slug = title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "");

		const created = createEvent({
			slug,
			title: title.trim(),
			category,
			summary:
				summary.trim() ||
				`Special ${category.toLowerCase()} hosted by Nachee Events.`,
			description: summary.trim(),
			coverImageUrl: coverUrl || "/images/story-studio.jpg",
			mode,
			venueLocation:
				venueLocation.trim() ||
				(mode === "virtual" ? "Private Virtual Session" : "Nachee Studio"),
			privateVirtualUrl: privateVirtualUrl.trim() || undefined,
			eventDateLabel: eventDateLabel.trim(),
			capacity: Math.max(1, Number(capacity) || 40),
			isFree,
			priceMinor,
			currency: "NGN",
			status: "published",
			formFields: draftFields,
		});

		try {
			await apiFetch("/v1/admin/events", {
				method: "POST",
				body: JSON.stringify({
					slug: created.slug,
					title: created.title,
					category: created.category,
					summary: created.summary,
					mode: created.mode,
					venueLocation: created.venueLocation,
					privateVirtualUrl: created.privateVirtualUrl,
					eventDateLabel: created.eventDateLabel,
					capacity: created.capacity,
					isFree: created.isFree,
					priceMinor: created.priceMinor,
					currency: "NGN",
					status: "published",
				}),
			});
		} catch {
			// Local store synced
		}

		setEditorOpen(false);
		toast.success(`"${created.title}" published with its registration form!`);
	}

	function handleExportCsv() {
		const headers = [
			"Ticket Code",
			"Event",
			"Guest Name",
			"Email",
			"Phone",
			"Status",
			"Form Version",
			"Answers",
		];
		const rows = registrations.map((r) => [
			r.ticketCode,
			r.eventTitle,
			r.guestName,
			r.guestEmail,
			r.guestPhone,
			r.status,
			`v${r.formVersionNumber}`,
			JSON.stringify(r.answers),
		]);
		const csv = [headers, ...rows]
			.map((r) =>
				r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","),
			)
			.join("\n");
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "nachee-event-registrations.csv";
		a.click();
		URL.revokeObjectURL(url);
		toast.success("Exported registrations CSV.");
	}

	// ---------------- UNIFIED EVENT + REGISTRATION FORM WORKSPACE ----------------
	if (editorOpen) {
		return (
			<div className="space-y-6">
				{/* Clean Editor Header */}
				<div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
					<div className="space-y-1">
						<button
							type="button"
							onClick={() => setEditorOpen(false)}
							className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
						>
							<ArrowLeft className="size-3.5" />
							Back to All Events
						</button>
						<h1 className="text-heading-card text-2xl text-ink">
							{editingEvent
								? `Edit: ${editingEvent.title}`
								: "Create New Event & Registration Form"}
						</h1>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => setEditorOpen(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							variant="deep"
							onClick={() => void handleSaveEventAndForm()}
						>
							<Save className="mr-2 size-4" />
							{editingEvent
								? "Save Event & Publish Form"
								: "Publish Event & Form"}
						</Button>
					</div>
				</div>

				{/* Integrated 2-Step Switcher inside the same Event */}
				<div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
					<button
						type="button"
						onClick={() => setEditorStep("details")}
						className={`inline-flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold transition-colors cursor-pointer ${
							editorStep === "details"
								? "border-purple-deep bg-purple-deep text-white"
								: "border-border-subtle bg-canvas text-ink hover:border-ink"
						}`}
					>
						<span className="font-mono text-xs opacity-80">1.</span>
						<Calendar className="size-4" />
						Event Details
					</button>
					<button
						type="button"
						onClick={() => setEditorStep("form")}
						className={`inline-flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold transition-colors cursor-pointer ${
							editorStep === "form"
								? "border-purple-deep bg-purple-deep text-white"
								: "border-border-subtle bg-canvas text-ink hover:border-ink"
						}`}
					>
						<span className="font-mono text-xs opacity-80">2.</span>
						<ClipboardList className="size-4" />
						Registration Form ({draftFields.length} questions)
					</button>
				</div>

				{/* STEP 1: Event Details */}
				{editorStep === "details" && (
					<div className="space-y-6 border border-border-subtle bg-canvas p-6">
						<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							<div className="space-y-1.5 sm:col-span-2">
								<Label htmlFor="ev-title">Event Title *</Label>
								<Input
									id="ev-title"
									placeholder="e.g. Bridal Floristry & Cake Styling Intensive"
									value={title}
									onChange={(e) => setTitle(e.target.value)}
									required
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="ev-cat">Category</Label>
								<select
									id="ev-cat"
									value={category}
									onChange={(e) => setCategory(e.target.value)}
									className="min-h-11 w-full border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value="Masterclass">Masterclass</option>
									<option value="Training">Training</option>
									<option value="Workshop">Workshop</option>
									<option value="Showcase">Showcase</option>
								</select>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="ev-date">Date &amp; Time *</Label>
								<Input
									id="ev-date"
									placeholder="e.g. March 15, 2027 · 10:00 AM"
									value={eventDateLabel}
									onChange={(e) => setEventDateLabel(e.target.value)}
									required
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="ev-mode">Mode</Label>
								<select
									id="ev-mode"
									value={mode}
									onChange={(e) =>
										setMode(
											e.target.value as "in_person" | "virtual" | "hybrid",
										)
									}
									className="min-h-11 w-full border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value="in_person">In-Person</option>
									<option value="virtual">Virtual</option>
									<option value="hybrid">Hybrid</option>
								</select>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="ev-cap">Seat Capacity</Label>
								<Input
									id="ev-cap"
									type="number"
									min="1"
									value={capacity}
									onChange={(e) => setCapacity(e.target.value)}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="ev-venue">Venue / Location</Label>
								<Input
									id="ev-venue"
									placeholder="e.g. Nachee Studio, Lagos"
									value={venueLocation}
									onChange={(e) => setVenueLocation(e.target.value)}
								/>
							</div>
							{(mode === "virtual" || mode === "hybrid") && (
								<div className="space-y-1.5 sm:col-span-2">
									<Label htmlFor="ev-vlink">
										Private Virtual Meeting Link (only revealed after guest
										confirmation)
									</Label>
									<Input
										id="ev-vlink"
										type="url"
										placeholder="https://meet.google.com/..."
										value={privateVirtualUrl}
										onChange={(e) => setPrivateVirtualUrl(e.target.value)}
									/>
								</div>
							)}
						</div>

						<div className="grid gap-4 border-t border-border-subtle pt-4 sm:grid-cols-2">
							<label className="flex min-h-11 cursor-pointer items-center gap-3 border border-border-subtle bg-editorial px-3.5 text-sm font-medium text-ink">
								<input
									type="checkbox"
									checked={isFree}
									onChange={(e) => setIsFree(e.target.checked)}
									className="size-4 accent-purple-deep"
								/>
								Free Event (instant registration, no payment required)
							</label>
							{!isFree && (
								<div className="space-y-1">
									<Label htmlFor="ev-price">Ticket Price (₦ NGN)</Label>
									<Input
										id="ev-price"
										type="number"
										min="100"
										step="100"
										value={priceNaira}
										onChange={(e) => setPriceNaira(e.target.value)}
									/>
								</div>
							)}
						</div>

						<div className="space-y-1.5">
							<Label htmlFor="ev-summary">Event Description</Label>
							<Textarea
								id="ev-summary"
								rows={3}
								placeholder="What attendees will learn or experience..."
								value={summary}
								onChange={(e) => setSummary(e.target.value)}
							/>
						</div>

						<MediaUploadField
							label="Upload Event Cover Photo from Your Device"
							accept="image/jpeg,image/png,image/webp"
							currentPreviewUrl={coverUrl || undefined}
							onFileSelected={(m) => setCoverUrl(m.previewUrl)}
							onClear={() => setCoverUrl("")}
						/>

						<div className="flex justify-end border-t border-border-subtle pt-4">
							<Button
								type="button"
								variant="outline"
								onClick={() => setEditorStep("form")}
							>
								Next: Customize Registration Form →
							</Button>
						</div>
					</div>
				)}

				{/* STEP 2: Integrated Registration Form Builder + Live Mobile Preview */}
				{editorStep === "form" && (
					<div className="grid items-start gap-6 lg:grid-cols-12">
						<div className="space-y-5 lg:col-span-7">
							{/* Add Custom Question Card */}
							<div className="space-y-4 border border-border-subtle bg-canvas p-5">
								<div>
									<h2 className="text-base font-bold text-ink">
										Add a Question to This Event&apos;s Form
									</h2>
									<p className="text-xs text-ink-muted">
										Ask guests anything helpful (e.g. dietary notes, experience
										level, t-shirt size). Contact details are already included.
									</p>
								</div>

								<div className="grid gap-3 sm:grid-cols-2">
									<div className="space-y-1.5">
										<Label htmlFor="cf-label">Question Label</Label>
										<Input
											id="cf-label"
											placeholder="e.g. Favourite Cake Flavour"
											value={newFieldLabel}
											onChange={(e) => setNewFieldLabel(e.target.value)}
										/>
									</div>
									<div className="space-y-1.5">
										<Label htmlFor="cf-type">Answer Type</Label>
										<select
											id="cf-type"
											value={newFieldType}
											onChange={(e) =>
												setNewFieldType(
													e.target.value as EventFormFieldItem["type"],
												)
											}
											className="min-h-11 w-full border border-border-subtle bg-canvas px-3 text-sm text-ink"
										>
											<option value="short_text">Short Text</option>
											<option value="long_text">Paragraph</option>
											<option value="select">Dropdown Options</option>
											<option value="checkbox">Checkbox</option>
											<option value="number">Number</option>
											<option value="date">Date</option>
										</select>
									</div>
								</div>

								{newFieldType === "select" && (
									<div className="space-y-1.5">
										<Label htmlFor="cf-options">
											Dropdown Choices (comma-separated)
										</Label>
										<Input
											id="cf-options"
											placeholder="Beginner, Intermediate, Professional"
											value={newFieldOptions}
											onChange={(e) => setNewFieldOptions(e.target.value)}
										/>
									</div>
								)}

								<div className="flex flex-wrap items-center justify-between gap-3 pt-1">
									<label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
										<input
											type="checkbox"
											checked={newFieldRequired}
											onChange={(e) => setNewFieldRequired(e.target.checked)}
											className="size-4 accent-purple-deep"
										/>
										Make this question required
									</label>
									<Button
										type="button"
										size="sm"
										variant="deep"
										onClick={handleAddCustomField}
									>
										<Plus className="mr-1.5 size-3.5" /> Add Question
									</Button>
								</div>
							</div>

							{/* Ordered Questions List */}
							<div className="border border-border-subtle bg-canvas">
								<div className="border-b border-border-subtle bg-editorial px-4 py-3">
									<p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
										Form Questions in Display Order ({draftFields.length})
									</p>
								</div>
								<div className="divide-y divide-border-subtle">
									{draftFields.map((field, idx) => (
										<div
											key={field.id}
											className="flex items-center justify-between gap-3 px-4 py-3"
										>
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<span className="font-mono text-xs text-purple-brand">
														{idx + 1}.
													</span>
													<span className="font-semibold text-ink">
														{field.label}
													</span>
													{field.required && (
														<span className="text-xs font-bold text-purple-brand">
															Required
														</span>
													)}
													{field.systemLocked && (
														<span className="inline-flex items-center gap-1 bg-editorial px-2 py-0.5 text-[10px] font-semibold uppercase text-ink-muted">
															<Lock className="size-2.5" /> Built-in Contact
														</span>
													)}
												</div>
												<p className="mt-0.5 pl-5 text-xs text-ink-muted">
													{field.type.replace("_", " ")}
													{field.options?.length
														? ` · ${field.options.join(", ")}`
														: ""}
												</p>
											</div>

											<div className="flex shrink-0 items-center gap-1">
												<button
													type="button"
													disabled={idx === 0}
													onClick={() => moveField(idx, -1)}
													aria-label={`Move ${field.label} up`}
													className="inline-flex size-8 items-center justify-center border border-border-subtle text-ink hover:border-ink disabled:opacity-30 cursor-pointer"
												>
													<ArrowUp className="size-3.5" />
												</button>
												<button
													type="button"
													disabled={idx === draftFields.length - 1}
													onClick={() => moveField(idx, 1)}
													aria-label={`Move ${field.label} down`}
													className="inline-flex size-8 items-center justify-center border border-border-subtle text-ink hover:border-ink disabled:opacity-30 cursor-pointer"
												>
													<ArrowDown className="size-3.5" />
												</button>
												{!field.systemLocked && (
													<button
														type="button"
														onClick={() =>
															setDraftFields((prev) =>
																prev.filter((f) => f.id !== field.id),
															)
														}
														aria-label={`Remove ${field.label}`}
														className="inline-flex size-8 items-center justify-center border border-border-subtle text-ink-muted hover:text-rose-700 cursor-pointer"
													>
														<Trash2 className="size-3.5" />
													</button>
												)}
											</div>
										</div>
									))}
								</div>
							</div>
						</div>

						{/* Live Guest Form Preview (Right Column, Sticky) */}
						<div className="lg:sticky lg:top-20 lg:col-span-5">
							<div className="border border-border-subtle bg-editorial p-5">
								<p className="text-mono-meta mb-3 text-purple-brand">
									Live Guest Form Preview
								</p>
								<div className="mx-auto max-w-[360px] space-y-3 border border-ink bg-canvas p-5">
									<div>
										<p className="text-xs font-semibold uppercase tracking-wider text-purple-brand">
											{isFree
												? "Free Registration"
												: formatMinorCurrency(
														Math.round((Number(priceNaira) || 0) * 100),
														"NGN",
													)}
										</p>
										<p className="font-display mt-1 text-base font-bold text-ink">
											{title.trim() || "Your Event Title"}
										</p>
									</div>

									<div className="space-y-2.5 border-t border-border-subtle pt-3">
										{draftFields.map((f) => (
											<div key={f.id} className="space-y-1">
												<p className="text-xs font-semibold text-ink">
													{f.label} {f.required ? "*" : ""}
												</p>
												<div className="min-h-9 border border-border-subtle bg-editorial/60 px-2.5 py-2 text-[11px] text-ink-muted">
													{f.placeholder ?? f.type.replace("_", " ")}
												</div>
											</div>
										))}
									</div>

									<div className="bg-purple-deep py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-white">
										{isFree ? "Confirm Free Registration" : "Reserve & Pay"}
									</div>
								</div>
							</div>
						</div>
					</div>
				)}
			</div>
		);
	}

	// ---------------- MAIN EVENTS & REGISTRATIONS DIRECTORY ----------------
	return (
		<div className="space-y-6">
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Special Events &amp; Trainings
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Events &amp; Registrations
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Create workshops or webinars with their custom registration form all
						in one place, and check in guests on event day.
					</p>
				</div>

				<Button type="button" variant="deep" onClick={openNewEventEditor}>
					<Plus className="mr-2 size-4" /> Create Event
				</Button>
			</div>

			{/* Clean 2-Tab Bar: Events | Registrations */}
			<div className="flex border-b border-border-subtle">
				<button
					type="button"
					onClick={() => setTab("events")}
					className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "events"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<Calendar className="size-4" />
					Events ({events.length})
				</button>
				<button
					type="button"
					onClick={() => setTab("registrations")}
					className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold cursor-pointer ${
						tab === "registrations"
							? "border-purple-deep text-purple-deep"
							: "border-transparent text-ink-muted hover:text-ink"
					}`}
				>
					<Users className="size-4" />
					Registrations ({registrations.length})
				</button>
			</div>

			{tab === "events" && (
				<div className="border border-border-subtle bg-canvas">
					<div className="overflow-x-auto">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
								<tr>
									<th className="px-4 py-3">Event</th>
									<th className="hidden px-4 py-3 md:table-cell">Mode</th>
									<th className="px-4 py-3">Fee</th>
									<th className="px-4 py-3">Seats</th>
									<th className="px-4 py-3">Form</th>
									<th className="px-4 py-3 text-right">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border-subtle">
								{eventsPage.pageItems.map((evt) => (
									<tr key={evt.id} className="hover:bg-editorial/50">
										<td className="px-4 py-3">
											<p className="font-semibold text-ink">{evt.title}</p>
											<p className="text-xs text-ink-muted">
												{evt.eventDateLabel} · {evt.category}
											</p>
										</td>
										<td className="hidden px-4 py-3 text-xs capitalize text-ink-secondary md:table-cell">
											{evt.mode.replace("_", " ")}
										</td>
										<td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
											{evt.isFree
												? "FREE"
												: formatMinorCurrency(evt.priceMinor, evt.currency)}
										</td>
										<td className="px-4 py-3 font-mono text-xs text-ink-secondary">
											{evt.seatsReserved} / {evt.capacity}
										</td>
										<td className="px-4 py-3">
											<span className="text-mono-meta bg-blush px-2 py-0.5 text-purple-deep">
												v{evt.formVersionNumber} · {evt.formFields.length}{" "}
												fields
											</span>
										</td>
										<td className="px-4 py-3 text-right">
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<button
														type="button"
														aria-label={`Actions for ${evt.title}`}
														className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
													>
														<MoreHorizontal className="size-4" />
													</button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onSelect={() =>
															openExistingEventEditor(evt, "details")
														}
													>
														<Calendar className="size-4 text-purple-brand" />
														Edit Event &amp; Form
													</DropdownMenuItem>
													<DropdownMenuItem
														onSelect={() =>
															openExistingEventEditor(evt, "form")
														}
													>
														<ClipboardList className="size-4 text-purple-brand" />
														Customize Form Questions
													</DropdownMenuItem>
													<DropdownMenuItem asChild>
														<a
															href={`/events/${evt.slug}`}
															target="_blank"
															rel="noopener noreferrer"
														>
															<Eye className="size-4 text-purple-brand" />
															View Public Page
														</a>
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														onSelect={() => setCloseEventTarget(evt)}
													>
														Close Registration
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
						page={eventsPage.page}
						totalItems={eventsPage.totalItems}
						pageSize={eventsPage.pageSize}
						onPageChange={eventsPage.setPage}
						itemLabel="events"
					/>
				</div>
			)}

			{tab === "registrations" && (
				<div className="space-y-4">
					<div className="flex justify-end">
						<Button type="button" variant="outline" onClick={handleExportCsv}>
							<Download className="mr-2 size-4" />
							Export CSV
						</Button>
					</div>

					<div className="border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="px-4 py-3">Ticket</th>
										<th className="px-4 py-3">Guest</th>
										<th className="hidden px-4 py-3 md:table-cell">Event</th>
										<th className="px-4 py-3">Status</th>
										<th className="px-4 py-3 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{regsPage.pageItems.map((reg) => (
										<tr key={reg.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3 font-mono text-xs font-semibold text-purple-brand">
												{reg.ticketCode}
											</td>
											<td className="px-4 py-3">
												<p className="font-semibold text-ink">
													{reg.guestName}
												</p>
												<p className="text-xs text-ink-muted">
													{reg.guestEmail} · {reg.guestPhone}
												</p>
											</td>
											<td className="hidden px-4 py-3 text-xs text-ink-secondary md:table-cell">
												{reg.eventTitle} (Form v{reg.formVersionNumber})
											</td>
											<td className="px-4 py-3">
												<span
													className={`text-mono-meta inline-flex px-2.5 py-0.5 uppercase ${
														reg.status === "checked_in" ||
														reg.status === "confirmed"
															? "bg-emerald-50 text-emerald-800"
															: "bg-blush text-purple-deep"
													}`}
												>
													{reg.status.replace("_", " ")}
												</span>
											</td>
											<td className="px-4 py-3 text-right">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${reg.ticketCode}`}
															className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setViewRegTarget(reg)}
														>
															<Eye className="size-4 text-purple-brand" />
															View Submitted Answers
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															disabled={reg.status === "checked_in"}
															onSelect={() => {
																checkInRegistration(reg.id);
																toast.success(`${reg.guestName} checked in!`);
															}}
														>
															<CheckCircle2 className="size-4 text-emerald-700" />
															Check In Attendee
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
							page={regsPage.page}
							totalItems={regsPage.totalItems}
							pageSize={regsPage.pageSize}
							onPageChange={regsPage.setPage}
							itemLabel="registrations"
						/>
					</div>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(viewRegTarget)}
				onOpenChange={(open) => {
					if (!open) setViewRegTarget(null);
				}}
				title={
					viewRegTarget
						? `${viewRegTarget.guestName} (${viewRegTarget.ticketCode})`
						: "Registration Answers"
				}
				description={
					viewRegTarget
						? `Submitted via Form v${viewRegTarget.formVersionNumber} for ${viewRegTarget.eventTitle}`
						: ""
				}
				detail={
					viewRegTarget && (
						<div className="space-y-1.5">
							<p>
								<strong>Email:</strong> {viewRegTarget.guestEmail}
							</p>
							<p>
								<strong>Phone:</strong> {viewRegTarget.guestPhone}
							</p>
							{Object.entries(viewRegTarget.answers).map(([k, v]) => (
								<p key={k}>
									<strong className="capitalize">
										{k.replaceAll("_", " ")}:
									</strong>{" "}
									{String(v)}
								</p>
							))}
						</div>
					)
				}
				confirmLabel="Close"
				cancelLabel="Done"
				onConfirm={() => setViewRegTarget(null)}
			/>

			<ConfirmDialog
				open={Boolean(closeEventTarget)}
				onOpenChange={(open) => {
					if (!open) setCloseEventTarget(null);
				}}
				tone="warning"
				title="Close event registrations?"
				description={
					closeEventTarget
						? `Closing "${closeEventTarget.title}" stops new guests from registering while preserving all confirmed tickets.`
						: ""
				}
				confirmLabel="Close Registration"
				onConfirm={() => {
					if (closeEventTarget) {
						updateEventStatus(closeEventTarget.id, "closed");
						toast.success("Event registration closed.");
					}
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/events")({
	component: AdminEventsPage,
});
