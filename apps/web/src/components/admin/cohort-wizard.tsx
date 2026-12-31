import {
	Button,
	Input,
	Label,
	MediaUploadField,
	Textarea,
	toast,
} from "@nachee/ui";
import {
	ArrowLeft,
	ArrowRight,
	BookOpen,
	Calendar,
	Check,
	Clock,
	Layers,
	Plus,
	Rocket,
	Save,
	Users,
} from "lucide-react";
import { useState } from "react";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import {
	type CohortDeliveryMode,
	type CohortRecord,
	type CohortTrack,
	type CourseRecord,
	countCourseLessons,
	formatTotalCourseDuration,
} from "@/stores/courses-store";

interface CohortWizardProps {
	allCourses: CourseRecord[];
	onCancel: () => void;
	onComplete: (
		cohort: CohortRecord,
		attachedCourseIds: string[],
		nextAction: "workspace" | "create-course",
	) => void;
}

const TRACK_OPTIONS: readonly CohortTrack[] = [
	"Event Management",
	"Bespoke Baking",
	"Corporate & Galas",
];

const DELIVERY_MODES: readonly CohortDeliveryMode[] = [
	"Online Live + Recorded",
	"Self-Paced Cohort",
	"Hybrid Studio + Online",
];

function slugify(value: string) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

function computeDurationLabel(start: string, end: string): string | null {
	if (!start || !end) return null;
	const s = new Date(start);
	const e = new Date(end);
	if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) {
		return null;
	}
	const diffDays = Math.round(
		(e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24),
	);
	if (diffDays >= 14) {
		const weeks = Math.max(1, Math.round(diffDays / 7));
		return `${weeks} ${weeks === 1 ? "Week" : "Weeks"}`;
	}
	return `${diffDays} ${diffDays === 1 ? "Day" : "Days"}`;
}

export function CohortWizard({
	allCourses,
	onCancel,
	onComplete,
}: CohortWizardProps) {
	const [id] = useState(`coh-${Date.now()}`);
	const [step, setStep] = useState<1 | 2 | 3>(1);

	// Step 1 — Identity
	const [name, setName] = useState("");
	const [track, setTrack] = useState<CohortTrack>("Event Management");
	const [description, setDescription] = useState("");
	const [thumbnailUrl, setThumbnailUrl] = useState("");

	// Step 2 — Schedule & Tuition
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [enrollmentDeadline, setEnrollmentDeadline] = useState("");
	const [durationLabel, setDurationLabel] = useState("8 Weeks");
	const [deliveryMode, setDeliveryMode] = useState<CohortDeliveryMode>(
		"Online Live + Recorded",
	);
	const [priceNaira, setPriceNaira] = useState("200000");
	const [unlimitedSeats, setUnlimitedSeats] = useState(true);
	const [capacity, setCapacity] = useState("50");

	// Step 3 — Add Courses
	const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

	const priceMinor = Math.max(0, Math.round((Number(priceNaira) || 0) * 100));

	function handleStartDateChange(val: string) {
		setStartDate(val);
		const auto = computeDurationLabel(val, endDate);
		if (auto) setDurationLabel(auto);
	}

	function handleEndDateChange(val: string) {
		setEndDate(val);
		const auto = computeDurationLabel(startDate, val);
		if (auto) setDurationLabel(auto);
	}

	function toggleCourseSelection(courseId: string) {
		setSelectedCourseIds((prev) =>
			prev.includes(courseId)
				? prev.filter((item) => item !== courseId)
				: [...prev, courseId],
		);
	}

	function goToStep(next: 1 | 2 | 3) {
		if (next > 1 && !name.trim()) {
			toast.error("Please enter a cohort name to continue.");
			return;
		}
		setStep(next);
	}

	function finalize(
		status: "draft" | "enrolling",
		nextAction: "workspace" | "create-course",
	) {
		if (!name.trim()) {
			toast.error("Please enter a cohort name.");
			setStep(1);
			return;
		}
		const record: CohortRecord = {
			id,
			name: name.trim(),
			slug: slugify(name.trim() || id),
			track,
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
			seatsReserved: 0,
			status,
			updatedAt: new Date().toISOString(),
		};
		onComplete(record, selectedCourseIds, nextAction);
	}

	const steps = [
		{ num: 1 as const, label: "Cohort Identity", hint: "Name, track & cover" },
		{
			num: 2 as const,
			label: "Schedule & Tuition",
			hint: "Dates, fee & seats",
		},
		{ num: 3 as const, label: "Add Courses", hint: "Attach or build first" },
	];

	return (
		<div className="space-y-6">
			{/* Top Header */}
			<div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas px-6 py-4">
				<div>
					<button
						type="button"
						onClick={onCancel}
						className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline"
					>
						<ArrowLeft className="size-3.5" />
						Back to Cohorts
					</button>
					<h1 className="text-heading-card mt-1 text-xl text-ink sm:text-2xl">
						Create New Cohort
					</h1>
				</div>
				<Button type="button" variant="outline" onClick={onCancel}>
					Cancel
				</Button>
			</div>

			{/* Interactive 3-Step Horizontal Stepper */}
			<nav
				aria-label="Cohort creation steps"
				className="grid gap-3 sm:grid-cols-3"
			>
				{steps.map((s) => {
					const active = step === s.num;
					const done = step > s.num;
					return (
						<button
							key={s.num}
							type="button"
							onClick={() => goToStep(s.num)}
							className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-all ${
								active
									? "border-purple-deep bg-purple-deep text-white shadow-sm"
									: done
										? "border-emerald-200 bg-emerald-50/60 text-ink"
										: "border-border-subtle bg-canvas text-ink-secondary hover:border-purple-brand/40"
							}`}
						>
							<span
								className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
									active
										? "bg-pink-brand text-[#160b24]"
										: done
											? "bg-emerald-600 text-white"
											: "bg-editorial text-ink-muted"
								}`}
							>
								{done ? <Check className="size-4" /> : s.num}
							</span>
							<div className="min-w-0">
								<p className="truncate text-sm font-bold">{s.label}</p>
								<p
									className={`truncate text-xs ${
										active ? "text-white/75" : "text-ink-muted"
									}`}
								>
									{s.hint}
								</p>
							</div>
						</button>
					);
				})}
			</nav>

			{/* Main Content + Compact Live Preview */}
			<div className="grid gap-6 lg:grid-cols-12">
				<div className="lg:col-span-8">
					{/* ================= STEP 1: COHORT IDENTITY ================= */}
					{step === 1 && (
						<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									Step 1 — Cohort Identity &amp; Cover
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Give your cohort a clear name, track, and cover artwork.
								</p>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="wiz-name">Cohort Name *</Label>
								<Input
									id="wiz-name"
									value={name}
									onChange={(e) => setName(e.target.value)}
									placeholder="e.g. Summer 2027 Luxury Wedding Direction Cohort"
								/>
							</div>

							<div className="space-y-2">
								<Label>Learning Track</Label>
								<div className="grid gap-2 sm:grid-cols-3">
									{TRACK_OPTIONS.map((opt) => {
										const active = track === opt;
										return (
											<button
												key={opt}
												type="button"
												onClick={() => setTrack(opt)}
												className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
													active
														? "border-purple-deep bg-purple-deep text-white"
														: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
												}`}
											>
												{opt}
											</button>
										);
									})}
								</div>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="wiz-desc">Cohort Overview</Label>
								<Textarea
									id="wiz-desc"
									rows={3}
									value={description}
									onChange={(e) => setDescription(e.target.value)}
									placeholder="Describe what learners will master across the courses in this cohort..."
								/>
							</div>

							<MediaUploadField
								label="Cover Image"
								accept="image/jpeg,image/png,image/webp"
								currentPreviewUrl={thumbnailUrl || undefined}
								onFileSelected={(m) => setThumbnailUrl(m.previewUrl)}
								onClear={() => setThumbnailUrl("")}
							/>

							<div className="flex justify-end border-t border-border-subtle pt-4">
								<Button
									type="button"
									variant="deep"
									onClick={() => goToStep(2)}
								>
									<span>Next: Schedule &amp; Tuition</span>
									<ArrowRight className="ml-1.5 size-4" />
								</Button>
							</div>
						</div>
					)}

					{/* ================= STEP 2: SCHEDULE & TUITION ================= */}
					{step === 2 && (
						<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									Step 2 — Schedule, Tuition &amp; Seats
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Pick start and end dates (duration auto-calculates), delivery
									mode, and tuition fee.
								</p>
							</div>

							<div className="grid gap-4 sm:grid-cols-3">
								<div className="space-y-1.5">
									<Label htmlFor="wiz-start">Start Date</Label>
									<Input
										id="wiz-start"
										type="date"
										value={startDate}
										onChange={(e) => handleStartDateChange(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="wiz-end">End Date</Label>
									<Input
										id="wiz-end"
										type="date"
										value={endDate}
										onChange={(e) => handleEndDateChange(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="wiz-deadline">Enrollment Closes</Label>
									<Input
										id="wiz-deadline"
										type="date"
										value={enrollmentDeadline}
										onChange={(e) => setEnrollmentDeadline(e.target.value)}
									/>
								</div>
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="wiz-duration">
										Duration Label (Auto-calculated)
									</Label>
									<Input
										id="wiz-duration"
										value={durationLabel}
										onChange={(e) => setDurationLabel(e.target.value)}
										placeholder="e.g. 8 Weeks"
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="wiz-price">Tuition Fee (₦ NGN)</Label>
									<Input
										id="wiz-price"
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
							</div>

							<div className="space-y-2">
								<Label>Delivery Format</Label>
								<div className="grid gap-2 sm:grid-cols-3">
									{DELIVERY_MODES.map((mode) => {
										const active = deliveryMode === mode;
										return (
											<button
												key={mode}
												type="button"
												onClick={() => setDeliveryMode(mode)}
												className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
													active
														? "border-purple-deep bg-purple-deep text-white"
														: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
												}`}
											>
												{mode}
											</button>
										);
									})}
								</div>
							</div>

							<div className="space-y-3 rounded-lg border border-border-subtle bg-editorial/40 p-4">
								<label className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-ink">
									<div>
										<span>Unlimited Enrollment Seats</span>
										<p className="text-xs font-normal text-ink-secondary">
											Turn off only if this cohort has a strict seat cap.
										</p>
									</div>
									<input
										type="checkbox"
										checked={unlimitedSeats}
										onChange={(e) => setUnlimitedSeats(e.target.checked)}
										className="size-4 accent-purple-deep"
									/>
								</label>
								{!unlimitedSeats && (
									<div className="max-w-xs space-y-1.5">
										<Label htmlFor="wiz-cap">Maximum Seats</Label>
										<Input
											id="wiz-cap"
											type="number"
											min="1"
											value={capacity}
											onChange={(e) => setCapacity(e.target.value)}
										/>
									</div>
								)}
							</div>

							<div className="flex items-center justify-between border-t border-border-subtle pt-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => setStep(1)}
								>
									<ArrowLeft className="mr-1.5 size-4" />
									Back
								</Button>
								<Button type="button" variant="deep" onClick={() => setStep(3)}>
									<span>Next: Add Courses</span>
									<ArrowRight className="ml-1.5 size-4" />
								</Button>
							</div>
						</div>
					)}

					{/* ================= STEP 3: ADD COURSES ================= */}
					{step === 3 && (
						<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-3">
								<h2 className="text-base font-bold text-ink">
									Step 3 — Add Courses to This Cohort
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Select existing courses from your Course Library, or jump
									straight into building a brand-new course for this cohort.
								</p>
							</div>

							{allCourses.length > 0 && (
								<div className="space-y-2.5">
									<Label>Attach from Course Library (Optional)</Label>
									<div className="space-y-2">
										{allCourses.map((course) => {
											const checked = selectedCourseIds.includes(course.id);
											return (
												<label
													key={course.id}
													className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
														checked
															? "border-purple-deep bg-blush/40"
															: "border-border-subtle bg-canvas hover:bg-editorial/40"
													}`}
												>
													<div className="flex min-w-0 items-center gap-3">
														<input
															type="checkbox"
															checked={checked}
															onChange={() => toggleCourseSelection(course.id)}
															className="size-4 shrink-0 accent-purple-deep"
														/>
														<img
															src={course.thumbnailUrl}
															alt={course.title}
															className="hidden h-12 w-18 shrink-0 rounded-md object-cover sm:block"
														/>
														<div className="min-w-0">
															<p className="truncate text-sm font-bold text-ink">
																{course.title}
															</p>
															<p className="text-xs text-ink-muted">
																{course.modules.length} mod ·{" "}
																{countCourseLessons(course.modules)} lessons ·{" "}
																{formatTotalCourseDuration(course.modules)}
															</p>
														</div>
													</div>
													<span className="shrink-0 font-mono text-[11px] text-purple-brand">
														v{course.versionNumber}
													</span>
												</label>
											);
										})}
									</div>
								</div>
							)}

							<div className="rounded-xl border border-dashed border-purple-brand/40 bg-blush/20 p-5">
								<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
									<div>
										<p className="text-sm font-bold text-ink">
											Want to build a brand-new course for this cohort?
										</p>
										<p className="mt-0.5 text-xs text-ink-secondary">
											Save this cohort now and jump straight into the Course
											Studio to add modules and upload 720p HD videos.
										</p>
									</div>
									<Button
										type="button"
										variant="deep"
										className="shrink-0"
										onClick={() => finalize("draft", "create-course")}
									>
										<Plus className="mr-1.5 size-4" />
										Create First Course
									</Button>
								</div>
							</div>

							<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => setStep(2)}
								>
									<ArrowLeft className="mr-1.5 size-4" />
									Back
								</Button>
								<div className="flex flex-wrap items-center gap-2">
									<Button
										type="button"
										variant="outline"
										onClick={() => finalize("draft", "workspace")}
									>
										<Save className="mr-1.5 size-4" />
										Save as Draft
									</Button>
									<Button
										type="button"
										variant="deep"
										disabled={selectedCourseIds.length === 0}
										onClick={() => finalize("enrolling", "workspace")}
									>
										<Rocket className="mr-1.5 size-4" />
										Create &amp; Open Enrollment
									</Button>
								</div>
							</div>
						</div>
					)}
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
								{track}
							</span>
						</div>
						<div className="space-y-3 p-5">
							<p className="font-heading text-lg font-bold leading-snug text-ink">
								{name.trim() || "Untitled Cohort"}
							</p>
							<p className="line-clamp-2 text-xs text-ink-secondary">
								{description.trim() ||
									"Your cohort overview will appear here on the Courses site."}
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
									{selectedCourseIds.length} course(s)
								</span>
								<span className="inline-flex items-center gap-1">
									<Users className="size-3.5 text-purple-brand" />
									{unlimitedSeats ? "Unlimited" : `${capacity} seats`}
								</span>
							</div>
							<div className="flex items-center justify-between border-t border-border-subtle pt-3">
								<span className="font-mono text-base font-bold text-purple-deep">
									{formatMinorCurrency(priceMinor, "NGN")}
								</span>
								<span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
									<Layers className="size-3 text-purple-brand" />
									Step {step} of 3
								</span>
							</div>
						</div>
					</div>
				</aside>
			</div>
		</div>
	);
}
