import {
	Button,
	ConfirmDialog,
	Input,
	Label,
	MediaUploadField,
	Textarea,
	toast,
} from "@nachee/ui";
import {
	AlertCircle,
	ArrowDown,
	ArrowLeft,
	ArrowUp,
	BookOpen,
	Calendar,
	CheckCircle2,
	Clock,
	Edit3,
	Layers,
	Plus,
	Rocket,
	Save,
	Sliders,
	Trash2,
	Users,
} from "lucide-react";
import { useState } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import {
	type CohortDeliveryMode,
	type CohortRecord,
	type CohortStatus,
	type CourseRecord,
	countCourseLessons,
	formatTotalCourseDuration,
} from "@/stores/courses-store";

interface CohortEditorProps {
	cohort: CohortRecord | null;
	allCourses: CourseRecord[];
	onBack: () => void;
	onSave: (cohort: CohortRecord) => void;
	onCreateCourseInCohort: (cohortId: string) => void;
	onEditCourse: (course: CourseRecord) => void;
	onAssignCourse: (courseId: string, cohortId: string) => void;
	onReorderCourse: (
		cohortId: string,
		courseId: string,
		direction: -1 | 1,
	) => void;
}

type WorkspaceTab = "curriculum" | "details" | "publish";

function slugify(value: string) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

export function CohortEditor({
	cohort,
	allCourses,
	onBack,
	onSave,
	onCreateCourseInCohort,
	onEditCourse,
	onAssignCourse,
	onReorderCourse,
}: CohortEditorProps) {
	const [id] = useState(cohort?.id ?? `coh-${Date.now()}`);
	const [activeTab, setActiveTab] = useState<WorkspaceTab>(
		cohort ? "curriculum" : "details",
	);
	const [name, setName] = useState(cohort?.name ?? "");
	const [description, setDescription] = useState(cohort?.description ?? "");
	const [thumbnailUrl, setThumbnailUrl] = useState(cohort?.thumbnailUrl ?? "");
	const [durationLabel, setDurationLabel] = useState(
		cohort?.durationLabel ?? "8 Weeks",
	);
	const [startDate, setStartDate] = useState(cohort?.startDate ?? "");
	const [endDate, setEndDate] = useState(cohort?.endDate ?? "");
	const [enrollmentDeadline, setEnrollmentDeadline] = useState(
		cohort?.enrollmentDeadline ?? "",
	);
	const [deliveryMode, setDeliveryMode] = useState<CohortDeliveryMode>(
		cohort?.deliveryMode ?? "Online Live + Recorded",
	);
	const [priceNaira, setPriceNaira] = useState(
		cohort ? String(Math.round(cohort.priceMinor / 100)) : "200000",
	);
	const [unlimitedSeats, setUnlimitedSeats] = useState(
		cohort ? cohort.capacity === null : true,
	);
	const [capacity, setCapacity] = useState(
		cohort?.capacity ? String(cohort.capacity) : "50",
	);
	const [status, setStatus] = useState<CohortStatus>(cohort?.status ?? "draft");
	const [attachCourseId, setAttachCourseId] = useState("");
	const [detachCourseTarget, setDetachCourseTarget] =
		useState<CourseRecord | null>(null);

	const cohortCourses = allCourses.filter((c) => c.cohortId === id);
	const attachableCourses = allCourses.filter((c) => c.cohortId !== id);
	const totalLessons = cohortCourses.reduce(
		(sum, c) => sum + countCourseLessons(c.modules),
		0,
	);
	const totalModules = cohortCourses.reduce(
		(sum, c) => sum + c.modules.length,
		0,
	);
	const priceMinor = Math.max(0, Math.round((Number(priceNaira) || 0) * 100));

	const readinessChecks = [
		{
			id: "title",
			label: "Cohort title set",
			passed: name.trim().length >= 3,
			fixTab: "details" as WorkspaceTab,
		},
		{
			id: "cover",
			label: "Cover image uploaded",
			passed: Boolean(thumbnailUrl.trim()),
			fixTab: "details" as WorkspaceTab,
		},
		{
			id: "schedule",
			label: "Schedule & tuition configured",
			passed: Boolean(durationLabel.trim()) && priceMinor >= 0,
			fixTab: "details" as WorkspaceTab,
		},
		{
			id: "courses",
			label: "At least 1 course with lessons attached",
			passed: cohortCourses.length > 0 && totalLessons > 0,
			fixTab: "curriculum" as WorkspaceTab,
		},
	];
	const allReady = readinessChecks.every((c) => c.passed);

	function buildRecord(overrideStatus?: CohortStatus): CohortRecord {
		return {
			id,
			name: name.trim(),
			slug: cohort?.slug || slugify(name.trim() || id),
			thumbnailUrl: thumbnailUrl || "/images/hero-luxury-bright.jpg",
			description:
				description.trim() ||
				"Structured cohort-based learning experience hosted by Nachee Events.",
			durationLabel: durationLabel.trim() || "6 Weeks",
			startDate: startDate || "2027-05-01",
			endDate: endDate || "2027-06-26",
			enrollmentDeadline: enrollmentDeadline || startDate || "2027-04-25",
			deliveryMode,
			priceMinor,
			currency: "NGN",
			capacity: unlimitedSeats ? null : Math.max(1, Number(capacity) || 50),
			seatsReserved: cohort?.seatsReserved ?? 0,
			status: overrideStatus ?? status,
			updatedAt: new Date().toISOString(),
		};
	}

	function handleSave(overrideStatus?: CohortStatus) {
		if (!name.trim()) {
			toast.error("Please enter a cohort name first.");
			setActiveTab("details");
			return;
		}
		const nextStatus = overrideStatus ?? status;
		setStatus(nextStatus);
		const record = buildRecord(nextStatus);
		onSave(record);
		toast.success(
			overrideStatus === "enrolling"
				? `"${record.name}" is now Open for Enrollment!`
				: overrideStatus === "draft"
					? `Saved "${record.name}" as draft.`
					: `Saved changes to "${record.name}".`,
		);
	}

	function handleAddNewCourseClick() {
		if (!name.trim()) {
			toast.error("Give this cohort a name first, then add courses inside it.");
			setActiveTab("details");
			return;
		}
		onSave(buildRecord());
		onCreateCourseInCohort(id);
	}

	const tabs = [
		{
			id: "curriculum" as const,
			label: `Courses & Curriculum (${cohortCourses.length})`,
			icon: BookOpen,
		},
		{
			id: "details" as const,
			label: "Details, Dates & Tuition",
			icon: Sliders,
		},
		{
			id: "publish" as const,
			label: "Publish & Status",
			icon: Rocket,
		},
	];

	return (
		<div className="space-y-6">
			{/* Top Sticky Workspace Header */}
			<div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas/95 px-5 py-4 backdrop-blur-sm sm:px-6">
				<div className="min-w-0 space-y-1">
					<button
						type="button"
						onClick={onBack}
						className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline"
					>
						<ArrowLeft className="size-3.5" />
						Back to Cohorts
					</button>
					<div className="flex flex-wrap items-center gap-2.5">
						<h1 className="text-heading-card truncate text-xl text-ink sm:text-2xl">
							{name.trim() || (cohort ? cohort.name : "New Cohort Workspace")}
						</h1>
						<span
							className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
								status === "enrolling"
									? "bg-emerald-50 text-emerald-700"
									: "bg-blush text-purple-deep"
							}`}
						>
							{status.replace("_", " ")}
						</span>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2.5">
					<Button type="button" variant="outline" onClick={onBack}>
						Cancel
					</Button>
					<Button type="button" variant="deep" onClick={() => handleSave()}>
						<Save className="mr-1.5 size-4" />
						Save Changes
					</Button>
				</div>
			</div>

			{/* 3 Focused Horizontal Workspace Tabs */}
			<div className="flex gap-1 overflow-x-auto border-b border-border-subtle">
				{tabs.map((tab) => {
					const Icon = tab.icon;
					const active = activeTab === tab.id;
					return (
						<button
							key={tab.id}
							type="button"
							onClick={() => setActiveTab(tab.id)}
							className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors ${
								active
									? "border-purple-deep text-purple-deep"
									: "border-transparent text-ink-muted hover:text-ink"
							}`}
						>
							<Icon className="size-4" />
							<span>{tab.label}</span>
						</button>
					);
				})}
			</div>

			{/* ================= TAB 1: COURSES & CURRICULUM ================= */}
			{activeTab === "curriculum" && (
				<div className="space-y-6">
					<div className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
						<div>
							<h2 className="text-base font-bold text-ink">
								Courses Inside This Cohort
							</h2>
							<p className="mt-0.5 text-xs text-ink-muted">
								{cohortCourses.length} course(s) · {totalModules} module(s) ·{" "}
								{totalLessons} lesson(s) unlocked together when learners enroll.
							</p>
						</div>
						<Button
							type="button"
							variant="deep"
							onClick={handleAddNewCourseClick}
						>
							<Plus className="mr-1.5 size-4" />
							Create New Course
						</Button>
					</div>

					{cohortCourses.length === 0 ? (
						<div className="rounded-xl border border-dashed border-border-subtle bg-canvas p-10 text-center">
							<BookOpen className="mx-auto size-9 text-ink-muted" />
							<p className="mt-3 text-base font-semibold text-ink">
								No courses inside this cohort yet
							</p>
							<p className="mx-auto mt-1 max-w-md text-xs text-ink-secondary">
								Create a new course with modules and 720p HD lessons, or attach
								an existing course from your Course Library below.
							</p>
							<Button
								type="button"
								variant="deep"
								className="mt-4"
								onClick={handleAddNewCourseClick}
							>
								<Plus className="mr-1.5 size-4" />
								Create First Course
							</Button>
						</div>
					) : (
						<div className="space-y-3">
							{cohortCourses.map((course, idx) => (
								<div
									key={course.id}
									className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-4 transition-colors hover:border-purple-brand/40 sm:flex-row sm:items-center"
								>
									<div className="flex items-start gap-4">
										<div className="flex flex-col gap-1 pt-1">
											<button
												type="button"
												disabled={idx === 0}
												onClick={() => onReorderCourse(id, course.id, -1)}
												aria-label="Move course up"
												className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border-subtle bg-editorial/50 text-ink disabled:opacity-30"
											>
												<ArrowUp className="size-3.5" />
											</button>
											<button
												type="button"
												disabled={idx === cohortCourses.length - 1}
												onClick={() => onReorderCourse(id, course.id, 1)}
												aria-label="Move course down"
												className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border-subtle bg-editorial/50 text-ink disabled:opacity-30"
											>
												<ArrowDown className="size-3.5" />
											</button>
										</div>

										<img
											src={course.thumbnailUrl}
											alt={course.title}
											className="hidden h-18 w-28 shrink-0 rounded-lg border border-border-subtle object-cover sm:block"
										/>

										<div className="min-w-0 space-y-1">
											<div className="flex flex-wrap items-center gap-2">
												<span className="rounded-full bg-blush px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-purple-deep">
													Course 0{idx + 1} · v{course.versionNumber}
												</span>
												<span className="text-xs text-ink-muted">
													{course.level} · {course.instructorName}
												</span>
											</div>
											<p className="text-base font-bold text-ink">
												{course.title}
											</p>
											<p className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
												<span className="inline-flex items-center gap-1 font-medium text-ink">
													<Layers className="size-3.5 text-purple-brand" />
													{course.modules.length} module(s) ·{" "}
													{countCourseLessons(course.modules)} lesson(s)
												</span>
												<span className="inline-flex items-center gap-1 font-mono">
													<Clock className="size-3.5" />
													{formatTotalCourseDuration(course.modules)}
												</span>
											</p>
										</div>
									</div>

									<div className="flex shrink-0 items-center gap-2">
										<Button
											type="button"
											size="sm"
											variant="outline"
											onClick={() => onEditCourse(course)}
										>
											<Edit3 className="mr-1.5 size-3.5" />
											Edit Modules &amp; Videos
										</Button>
										<button
											type="button"
											onClick={() => setDetachCourseTarget(course)}
											aria-label={`Remove ${course.title} from cohort`}
											className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:border-rose-300 hover:text-rose-700"
										>
											<Trash2 className="size-4" />
										</button>
									</div>
								</div>
							))}
						</div>
					)}

					{/* Attach Existing Course from Course Library */}
					{attachableCourses.length > 0 && (
						<div className="rounded-xl border border-border-subtle bg-canvas p-5">
							<Label htmlFor="attach-existing-course">
								Attach an Existing Course from Course Library
							</Label>
							<div className="mt-2 flex flex-col gap-2 sm:flex-row">
								<select
									id="attach-existing-course"
									value={attachCourseId}
									onChange={(e) => setAttachCourseId(e.target.value)}
									className="h-10 flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value="">Choose a course to attach...</option>
									{attachableCourses.map((c) => (
										<option key={c.id} value={c.id}>
											{c.title} ({c.modules.length} mod ·{" "}
											{countCourseLessons(c.modules)} lessons)
										</option>
									))}
								</select>
								<Button
									type="button"
									variant="outline"
									disabled={!attachCourseId}
									onClick={() => {
										if (!attachCourseId) return;
										onAssignCourse(attachCourseId, id);
										setAttachCourseId("");
										toast.success("Course attached to this cohort.");
									}}
								>
									Attach to Cohort
								</Button>
							</div>
						</div>
					)}
				</div>
			)}

			{/* ================= TAB 2: DETAILS, DATES & TUITION ================= */}
			{activeTab === "details" && (
				<div className="grid gap-6 lg:grid-cols-12">
					<div className="space-y-6 lg:col-span-8">
						{/* Basics & Cover */}
						<section className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									1. Basics &amp; Cover Image
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Name, overview, and cover artwork shown on the public Courses
									site.
								</p>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="cohort-name">Cohort Name *</Label>
								<Input
									id="cohort-name"
									value={name}
									onChange={(e) => setName(e.target.value)}
									placeholder="e.g. Summer 2027 Luxury Wedding Direction Cohort"
								/>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="cohort-desc">Overview</Label>
								<Textarea
									id="cohort-desc"
									rows={3}
									value={description}
									onChange={(e) => setDescription(e.target.value)}
									placeholder="Describe the cohort experience, mentorship, and outcomes..."
								/>
							</div>

							<MediaUploadField
								label="Cohort Cover Thumbnail"
								accept="image/jpeg,image/png,image/webp"
								currentPreviewUrl={thumbnailUrl || undefined}
								onFileSelected={(m) => setThumbnailUrl(m.previewUrl)}
								onClear={() => setThumbnailUrl("")}
							/>
						</section>

						{/* Schedule, Fee & Seats */}
						<section className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									2. Schedule, Tuition &amp; Seats
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Timeline, delivery format, fee, and enrollment seat policy.
								</p>
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="cohort-duration">Duration Label *</Label>
									<Input
										id="cohort-duration"
										value={durationLabel}
										onChange={(e) => setDurationLabel(e.target.value)}
										placeholder="e.g. 8 Weeks"
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="cohort-mode">Delivery Format</Label>
									<select
										id="cohort-mode"
										value={deliveryMode}
										onChange={(e) =>
											setDeliveryMode(e.target.value as CohortDeliveryMode)
										}
										className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
									>
										<option value="Online Live + Recorded">
											Online Live + Recorded
										</option>
										<option value="Self-Paced Cohort">Self-Paced Cohort</option>
										<option value="Hybrid Studio + Online">
											Hybrid Studio + Online
										</option>
									</select>
								</div>
							</div>

							<div className="grid gap-4 sm:grid-cols-3">
								<div className="space-y-1.5">
									<Label htmlFor="cohort-start">Start Date</Label>
									<Input
										id="cohort-start"
										type="date"
										value={startDate}
										onChange={(e) => setStartDate(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="cohort-end">End Date</Label>
									<Input
										id="cohort-end"
										type="date"
										value={endDate}
										onChange={(e) => setEndDate(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="cohort-deadline">Enrollment Closes</Label>
									<Input
										id="cohort-deadline"
										type="date"
										value={enrollmentDeadline}
										onChange={(e) => setEnrollmentDeadline(e.target.value)}
									/>
								</div>
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="cohort-price">Tuition Fee (₦ NGN)</Label>
									<Input
										id="cohort-price"
										type="number"
										min="0"
										step="1000"
										value={priceNaira}
										onChange={(e) => setPriceNaira(e.target.value)}
									/>
									<p className="font-mono text-[11px] text-ink-muted">
										Shown to learners: {formatMinorCurrency(priceMinor, "NGN")}
									</p>
								</div>
								<div className="flex items-end">
									<label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-border-subtle bg-editorial/40 px-4 py-2.5 text-sm font-medium text-ink">
										<span>Unlimited Seats</span>
										<input
											type="checkbox"
											checked={unlimitedSeats}
											onChange={(e) => setUnlimitedSeats(e.target.checked)}
											className="size-4 accent-purple-deep"
										/>
									</label>
								</div>
							</div>

							{!unlimitedSeats && (
								<div className="max-w-xs space-y-1.5">
									<Label htmlFor="cohort-capacity">Maximum Seat Limit</Label>
									<Input
										id="cohort-capacity"
										type="number"
										min="1"
										value={capacity}
										onChange={(e) => setCapacity(e.target.value)}
									/>
								</div>
							)}
						</section>
					</div>

					{/* Compact Live Learner Card Preview */}
					<aside className="lg:col-span-4">
						<div className="sticky top-24 overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-sm">
							<div className="relative h-40 w-full bg-editorial">
								<img
									src={thumbnailUrl || "/images/hero-luxury-bright.jpg"}
									alt={name || "Cohort preview"}
									className="h-full w-full object-cover"
								/>
								<span className="absolute left-3 top-3 rounded-full bg-[#160b24]/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">
									Live Card Preview
								</span>
							</div>
							<div className="space-y-3 p-5">
								<p className="font-heading text-lg font-bold leading-snug text-ink">
									{name.trim() || "Untitled Cohort"}
								</p>
								<p className="line-clamp-2 text-xs text-ink-secondary">
									{description.trim() ||
										"Add a short cohort overview so prospective learners know what they'll master."}
								</p>
								<div className="grid grid-cols-2 gap-2 border-t border-border-subtle pt-3 text-xs text-ink-muted">
									<span className="inline-flex items-center gap-1">
										<Clock className="size-3.5 text-purple-brand" />
										{durationLabel || "TBA"}
									</span>
									<span className="inline-flex items-center gap-1">
										<Calendar className="size-3.5 text-purple-brand" />
										{startDate || "Start TBA"}
									</span>
									<span className="inline-flex items-center gap-1">
										<BookOpen className="size-3.5 text-purple-brand" />
										{cohortCourses.length} course(s)
									</span>
									<span className="inline-flex items-center gap-1">
										<Users className="size-3.5 text-purple-brand" />
										{unlimitedSeats ? "Unlimited" : `${capacity} seats`}
									</span>
								</div>
								<div className="border-t border-border-subtle pt-3 font-mono text-base font-bold text-purple-deep">
									{formatMinorCurrency(priceMinor, "NGN")}
								</div>
							</div>
						</div>
					</aside>
				</div>
			)}

			{/* ================= TAB 3: PUBLISH & STATUS ================= */}
			{activeTab === "publish" && (
				<div className="grid gap-6 lg:grid-cols-12">
					<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6 lg:col-span-7">
						<div className="border-b border-border-subtle pb-3">
							<h2 className="text-base font-bold text-ink">
								Launch Readiness Checklist
							</h2>
							<p className="mt-0.5 text-xs text-ink-muted">
								Verify these essentials before opening enrollment to learners.
							</p>
						</div>

						<ul className="space-y-3">
							{readinessChecks.map((check) => (
								<li
									key={check.id}
									className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/40 px-4 py-3"
								>
									<span className="inline-flex items-center gap-2.5 text-sm font-medium text-ink">
										{check.passed ? (
											<CheckCircle2 className="size-4.5 shrink-0 text-emerald-600" />
										) : (
											<AlertCircle className="size-4.5 shrink-0 text-amber-600" />
										)}
										<span>{check.label}</span>
									</span>
									{!check.passed && (
										<button
											type="button"
											onClick={() => setActiveTab(check.fixTab)}
											className="cursor-pointer text-xs font-semibold text-purple-brand hover:underline"
										>
											Fix now →
										</button>
									)}
								</li>
							))}
						</ul>
					</div>

					<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6 lg:col-span-5">
						<div className="border-b border-border-subtle pb-3">
							<h2 className="text-base font-bold text-ink">
								Cohort Visibility &amp; Actions
							</h2>
							<p className="mt-0.5 text-xs text-ink-muted">
								Current status:{" "}
								<strong className="uppercase text-purple-deep">
									{status.replace("_", " ")}
								</strong>
							</p>
						</div>

						<div className="space-y-3">
							<Button
								type="button"
								variant="deep"
								className="w-full"
								disabled={!allReady}
								onClick={() => handleSave("enrolling")}
							>
								<Rocket className="mr-1.5 size-4" />
								Open Enrollment
							</Button>
							{!allReady && (
								<p className="text-xs text-amber-700">
									Complete all checklist items on the left to open enrollment.
								</p>
							)}
							<Button
								type="button"
								variant="outline"
								className="w-full"
								onClick={() => handleSave("draft")}
							>
								Save as Draft
							</Button>
							<div className="pt-2">
								<Label htmlFor="cohort-status-select">
									Or set lifecycle status manually
								</Label>
								<select
									id="cohort-status-select"
									value={status}
									onChange={(e) => setStatus(e.target.value as CohortStatus)}
									className="mt-1.5 h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value="draft">Draft (Hidden)</option>
									<option value="enrolling">Enrolling (Open to Public)</option>
									<option value="in_progress">In Progress (Closed)</option>
									<option value="completed">Completed</option>
									<option value="archived">Archived</option>
								</select>
							</div>
						</div>
					</div>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(detachCourseTarget)}
				onOpenChange={(open) => {
					if (!open) setDetachCourseTarget(null);
				}}
				title="Remove Course from Cohort?"
				description={`Remove "${detachCourseTarget?.title ?? ""}" from this cohort? The course will remain available in your Course Library.`}
				confirmLabel="Remove Course"
				tone="destructive"
				onConfirm={() => {
					if (detachCourseTarget) {
						onAssignCourse(detachCourseTarget.id, "");
						toast.success(
							`Removed "${detachCourseTarget.title}" from this cohort.`,
						);
						setDetachCourseTarget(null);
					}
				}}
			/>
		</div>
	);
}
