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
	ArrowLeft,
	BookOpen,
	Calendar,
	Clock,
	Edit3,
	Plus,
	Save,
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
}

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
}: CohortEditorProps) {
	const [id] = useState(cohort?.id ?? `coh-${Date.now()}`);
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
	const [status, setStatus] = useState<CohortStatus>(
		cohort?.status ?? "enrolling",
	);
	const [attachCourseId, setAttachCourseId] = useState("");
	const [detachCourseTarget, setDetachCourseTarget] =
		useState<CourseRecord | null>(null);

	const cohortCourses = allCourses.filter((c) => c.cohortId === id);
	const attachableCourses = allCourses.filter((c) => c.cohortId !== id);

	function buildRecord(): CohortRecord {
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
			priceMinor: Math.max(0, Math.round((Number(priceNaira) || 0) * 100)),
			currency: "NGN",
			capacity: unlimitedSeats ? null : Math.max(1, Number(capacity) || 50),
			seatsReserved: cohort?.seatsReserved ?? 0,
			status,
			updatedAt: new Date().toISOString(),
		};
	}

	function handleSave() {
		if (!name.trim()) {
			toast.error("Please enter a cohort name.");
			return;
		}
		const record = buildRecord();
		onSave(record);
		toast.success(
			cohort
				? `Updated cohort "${record.name}".`
				: `Created cohort "${record.name}".`,
		);
	}

	function handleAddNewCourseClick() {
		if (!name.trim()) {
			toast.error("Give this cohort a name first, then add courses inside it.");
			return;
		}
		onSave(buildRecord());
		onCreateCourseInCohort(id);
	}

	return (
		<div className="space-y-6">
			{/* Top Sticky Action Bar */}
			<div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas/95 px-6 py-4 backdrop-blur-sm">
				<div className="min-w-0 space-y-1">
					<button
						type="button"
						onClick={onBack}
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
					>
						<ArrowLeft className="size-3.5" />
						Back to Cohorts &amp; Courses
					</button>
					<div className="flex flex-wrap items-center gap-2.5">
						<h1 className="text-heading-card text-xl text-ink sm:text-2xl">
							{cohort ? cohort.name : "Create New Cohort"}
						</h1>
						<span className="rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
							{status.replace("_", " ")}
						</span>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2.5">
					<Button type="button" variant="outline" onClick={onBack}>
						Cancel
					</Button>
					<Button type="button" variant="deep" onClick={handleSave}>
						<Save className="mr-1.5 size-4" />
						{cohort ? "Save Cohort" : "Create Cohort"}
					</Button>
				</div>
			</div>

			{/* 2-Column Studio Grid */}
			<div className="grid gap-6 lg:grid-cols-12">
				{/* Left Column: Details, Thumbnail, Schedule & Tuition */}
				<div className="space-y-6 lg:col-span-7">
					{/* Identity & Cover */}
					<section className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
						<div className="border-b border-border-subtle pb-3">
							<h2 className="text-base font-bold text-ink">
								Cohort Details &amp; Cover Image
							</h2>
							<p className="mt-0.5 text-xs text-ink-muted">
								Define the cohort name, description, and cover thumbnail shown
								to prospective learners.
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
								placeholder="Describe the cohort experience, live mentorship, and what learners achieve..."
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

					{/* Schedule, Duration, Tuition & Seats */}
					<section className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
						<div className="border-b border-border-subtle pb-3">
							<h2 className="text-base font-bold text-ink">
								Duration, Schedule &amp; Tuition
							</h2>
							<p className="mt-0.5 text-xs text-ink-muted">
								Set the cohort timeline, fee, and enrollment rules.
							</p>
						</div>

						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1.5">
								<Label htmlFor="cohort-duration">Cohort Duration *</Label>
								<Input
									id="cohort-duration"
									value={durationLabel}
									onChange={(e) => setDurationLabel(e.target.value)}
									placeholder="e.g. 8 Weeks, 6 Weeks"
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
									Formatted:{" "}
									{formatMinorCurrency(
										Math.max(0, Math.round((Number(priceNaira) || 0) * 100)),
										"NGN",
									)}
								</p>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="cohort-status">Enrollment Status</Label>
								<select
									id="cohort-status"
									value={status}
									onChange={(e) => setStatus(e.target.value as CohortStatus)}
									className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value="draft">Draft</option>
									<option value="enrolling">Enrolling (Open)</option>
									<option value="in_progress">In Progress</option>
									<option value="completed">Completed</option>
									<option value="archived">Archived</option>
								</select>
							</div>
						</div>

						{/* Unlimited Seats Toggle */}
						<div className="space-y-3 rounded-lg border border-border-subtle bg-editorial/40 p-4">
							<label className="flex items-start justify-between gap-4 text-sm font-medium text-ink cursor-pointer">
								<div>
									<span>Unlimited Enrollment Seats</span>
									<p className="mt-0.5 text-xs font-normal text-ink-secondary">
										Leave enabled for open online cohorts. Turn off only if you
										want a strict maximum seat limit.
									</p>
								</div>
								<input
									type="checkbox"
									checked={unlimitedSeats}
									onChange={(e) => setUnlimitedSeats(e.target.checked)}
									className="mt-1 size-4 shrink-0 accent-purple-deep"
								/>
							</label>
							{!unlimitedSeats && (
								<div className="max-w-xs space-y-1.5 pt-1">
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
						</div>
					</section>
				</div>

				{/* Right Column: Courses in This Cohort + Live Preview Card */}
				<div className="space-y-6 lg:col-span-5">
					<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
						<div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3">
							<div>
								<h2 className="text-base font-bold text-ink">
									Courses in This Cohort ({cohortCourses.length})
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Enrolled learners unlock every course listed below.
								</p>
							</div>
							<Button
								type="button"
								size="sm"
								variant="deep"
								className="shrink-0"
								onClick={handleAddNewCourseClick}
							>
								<Plus className="mr-1 size-3.5" />
								New Course
							</Button>
						</div>

						{cohortCourses.length === 0 ? (
							<div className="rounded-lg border border-dashed border-border-subtle bg-editorial/40 p-6 text-center">
								<BookOpen className="mx-auto size-7 text-ink-muted" />
								<p className="mt-2 text-sm font-semibold text-ink">
									No courses inside this cohort yet
								</p>
								<p className="mt-1 text-xs text-ink-secondary">
									Click <strong>New Course</strong> above or attach an existing
									course below.
								</p>
							</div>
						) : (
							<div className="space-y-3">
								{cohortCourses.map((course) => (
									<div
										key={course.id}
										className="flex gap-3 rounded-lg border border-border-subtle bg-editorial/30 p-3 transition-colors hover:border-purple-brand/40"
									>
										<img
											src={course.thumbnailUrl}
											alt={course.title}
											className="h-16 w-24 shrink-0 rounded-md border border-border-subtle object-cover"
										/>
										<div className="min-w-0 flex-1">
											<p className="line-clamp-1 text-sm font-bold text-ink">
												{course.title}
											</p>
											<p className="mt-0.5 text-xs text-ink-muted">
												{course.modules.length} mod ·{" "}
												{countCourseLessons(course.modules)} lessons ·{" "}
												{formatTotalCourseDuration(course.modules)} ·{" "}
												<span className="font-mono text-purple-brand">
													v{course.versionNumber} (immutable)
												</span>
											</p>
											<div className="mt-2 flex items-center gap-2">
												<button
													type="button"
													onClick={() => onEditCourse(course)}
													className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2.5 py-1 text-xs font-semibold text-ink hover:border-purple-deep hover:text-purple-deep cursor-pointer"
												>
													<Edit3 className="size-3" />
													Edit Course
												</button>
												<button
													type="button"
													onClick={() => setDetachCourseTarget(course)}
													className="inline-flex items-center gap-1 px-2 py-1 text-xs text-ink-muted hover:text-rose-700 cursor-pointer"
												>
													<Trash2 className="size-3" />
													Remove
												</button>
											</div>
										</div>
									</div>
								))}
							</div>
						)}

						{attachableCourses.length > 0 && (
							<div className="space-y-2 border-t border-border-subtle pt-4">
								<Label htmlFor="attach-existing-course">
									Attach an Existing Course
								</Label>
								<div className="flex gap-2">
									<select
										id="attach-existing-course"
										value={attachCourseId}
										onChange={(e) => setAttachCourseId(e.target.value)}
										className="h-10 flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-xs text-ink"
									>
										<option value="">Choose a course...</option>
										{attachableCourses.map((c) => (
											<option key={c.id} value={c.id}>
												{c.title} (v{c.versionNumber})
											</option>
										))}
									</select>
									<Button
										type="button"
										size="sm"
										variant="outline"
										disabled={!attachCourseId}
										onClick={() => {
											if (!attachCourseId) return;
											onAssignCourse(attachCourseId, id);
											setAttachCourseId("");
											toast.success("Course added to this cohort.");
										}}
									>
										Add
									</Button>
								</div>
							</div>
						)}
					</section>

					{/* Live Visual Preview Card */}
					<section className="overflow-hidden rounded-xl border border-purple-deep/20 bg-purple-deep text-white">
						<div className="relative h-32 w-full overflow-hidden bg-black/30">
							<img
								src={thumbnailUrl || "/images/hero-luxury-bright.jpg"}
								alt={name || "Cohort preview"}
								className="h-full w-full object-cover opacity-80"
							/>
							<span className="absolute left-3 top-3 rounded-full bg-purple-deep/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-blush">
								Live Card Preview
							</span>
						</div>
						<div className="space-y-3 p-5">
							<p className="font-display text-lg font-bold leading-snug">
								{name.trim() || "Untitled Cohort"}
							</p>
							<div className="grid grid-cols-2 gap-2.5 text-xs text-white/85">
								<span className="inline-flex items-center gap-1.5">
									<Clock className="size-3.5 text-blush" />
									{durationLabel || "Duration TBA"}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Users className="size-3.5 text-blush" />
									{unlimitedSeats
										? `${cohort?.seatsReserved ?? 0} enrolled · Unlimited`
										: `${cohort?.seatsReserved ?? 0} / ${capacity || 50} seats`}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<Calendar className="size-3.5 text-blush" />
									{startDate || "Start TBA"}
								</span>
								<span className="font-mono font-semibold text-blush">
									{formatMinorCurrency(
										Math.max(0, Math.round((Number(priceNaira) || 0) * 100)),
										"NGN",
									)}
								</span>
							</div>
						</div>
					</section>
				</div>
			</div>

			<ConfirmDialog
				open={Boolean(detachCourseTarget)}
				onOpenChange={(open) => {
					if (!open) setDetachCourseTarget(null);
				}}
				title="Remove Course from Cohort?"
				description={`"${detachCourseTarget?.title ?? ""}" will be detached from this cohort. The course itself and its lessons will not be deleted.`}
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
