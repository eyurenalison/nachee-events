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
	ArrowDown,
	ArrowLeft,
	ArrowUp,
	Award,
	BookOpen,
	Check,
	CheckCircle2,
	ClipboardList,
	Clock,
	FileText,
	Film,
	Layers,
	Plus,
	Save,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { ResumableVideoUploader } from "@/components/admin/resumable-video-uploader";
import {
	type CohortRecord,
	type CourseLevel,
	type CourseRecord,
	countCourseLessons,
	formatTotalCourseDuration,
	type LessonItem,
	type LessonType,
	type ModuleItem,
} from "@/stores/courses-store";

interface CourseStudioProps {
	course: CourseRecord | null;
	defaultCohortId?: string;
	cohorts: CohortRecord[];
	onBack: () => void;
	onSave: (course: CourseRecord, publishNewVersion: boolean) => void;
}

type StudioSection = "overview" | "curriculum" | "settings";

function slugify(value: string) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

const LESSON_TYPE_META: Record<
	LessonType,
	{ label: string; short: string; icon: typeof Film }
> = {
	video: { label: "Video Lesson (720p HLS)", short: "Video", icon: Film },
	reading: { label: "Reading / Guide", short: "Reading", icon: FileText },
	assignment: {
		label: "Practical Assignment",
		short: "Assignment",
		icon: ClipboardList,
	},
};

export function CourseStudio({
	course,
	defaultCohortId,
	cohorts,
	onBack,
	onSave,
}: CourseStudioProps) {
	const [section, setSection] = useState<StudioSection>("overview");
	const [id] = useState(course?.id ?? `crs-${Date.now()}`);
	const [cohortId, setCohortId] = useState(
		course?.cohortId ?? defaultCohortId ?? cohorts[0]?.id ?? "",
	);
	const [title, setTitle] = useState(course?.title ?? "");
	const [subtitle, setSubtitle] = useState(course?.subtitle ?? "");
	const [category, setCategory] = useState(
		course?.category ?? "Weddings (Traditional & White)",
	);
	const [level, setLevel] = useState<CourseLevel>(
		course?.level ?? "All Levels",
	);
	const [instructorName, setInstructorName] = useState(
		course?.instructorName ?? "Nachee Events Lead Director",
	);
	const [instructorRole, setInstructorRole] = useState(
		course?.instructorRole ?? "Creative Director & Principal Planner",
	);
	const [thumbnailUrl, setThumbnailUrl] = useState(course?.thumbnailUrl ?? "");
	const [summary, setSummary] = useState(course?.summary ?? "");
	const [learningOutcomes, setLearningOutcomes] = useState<string[]>(
		course?.learningOutcomes ?? [
			"Master end-to-end event planning workflows and client management",
		],
	);
	const [newOutcome, setNewOutcome] = useState("");
	const [certificateEnabled, setCertificateEnabled] = useState(
		course?.certificateEnabled ?? true,
	);
	const [completionThresholdPercent, setCompletionThresholdPercent] = useState(
		course?.completionThresholdPercent ?? 85,
	);

	const [modules, setModules] = useState<ModuleItem[]>(() =>
		course?.modules
			? structuredClone(course.modules)
			: [
					{
						id: `mod-${Date.now()}`,
						title: "Module 1: Foundations & Orientation",
						description:
							"Core principles, expectations, and essential planning toolkits.",
						releaseLabel: "Week 1",
						lessons: [
							{
								id: `les-${Date.now()}`,
								title: "Welcome & Course Roadmap",
								type: "video",
								durationMinutes: 12,
								description:
									"Meet your instructor and review the milestones for this course.",
								videoStatus: "none",
								isFreePreview: true,
								isRequired: true,
							},
						],
					},
				],
	);

	// Selected lesson in Curriculum Master-Detail view
	const firstMod = modules[0];
	const firstLesson = firstMod?.lessons[0];
	const [selectedLessonRef, setSelectedLessonRef] = useState<{
		modId: string;
		lessonId: string;
	} | null>(
		firstMod && firstLesson
			? { modId: firstMod.id, lessonId: firstLesson.id }
			: null,
	);
	const [newModuleTitle, setNewModuleTitle] = useState("");
	const [moduleToDelete, setModuleToDelete] = useState<ModuleItem | null>(null);

	const assignedCohort = cohorts.find((c) => c.id === cohortId);

	// Resolve currently selected module & lesson
	const selectedModule = selectedLessonRef
		? modules.find((m) => m.id === selectedLessonRef.modId)
		: undefined;
	const selectedLesson =
		selectedModule && selectedLessonRef
			? selectedModule.lessons.find((l) => l.id === selectedLessonRef.lessonId)
			: undefined;

	function buildCourseRecord(publish: boolean): CourseRecord {
		return {
			id,
			cohortId,
			slug: course?.slug || slugify(title.trim() || id),
			title: title.trim(),
			subtitle: subtitle.trim(),
			category: category.trim() || "Events Management",
			level,
			instructorName: instructorName.trim() || "Nachee Events Studio",
			instructorRole: instructorRole.trim() || "Lead Instructor",
			thumbnailUrl: thumbnailUrl || "/images/hero-luxury-bright.jpg",
			summary: summary.trim() || "Cohort-based masterclass by Nachee Events.",
			learningOutcomes: learningOutcomes.filter((o) => o.trim().length > 0),
			certificateEnabled,
			completionThresholdPercent,
			versionNumber: course?.versionNumber ?? 1,
			status: publish ? "published" : (course?.status ?? "draft"),
			modules,
			updatedAt: new Date().toISOString(),
		};
	}

	function handleSave(publish: boolean) {
		if (!title.trim()) {
			toast.error("Please enter a course title before saving.");
			setSection("overview");
			return;
		}
		if (modules.length === 0) {
			toast.error("Add at least one module to your curriculum.");
			setSection("curriculum");
			return;
		}
		const record = buildCourseRecord(publish);
		onSave(record, publish);
		toast.success(
			publish
				? `Published "${record.title}" (v${course ? course.versionNumber + 1 : 1}).`
				: `Saved draft changes for "${record.title}".`,
		);
	}

	function addModule() {
		const modTitle =
			newModuleTitle.trim() || `Module ${modules.length + 1}: New Section`;
		const modId = `mod-${Date.now()}`;
		const lessonId = `les-${Date.now() + 1}`;
		setModules((prev) => [
			...prev,
			{
				id: modId,
				title: modTitle,
				description: "",
				releaseLabel: `Week ${prev.length + 1}`,
				lessons: [
					{
						id: lessonId,
						title: "Lesson 1: Introduction",
						type: "video",
						durationMinutes: 15,
						description: "",
						videoStatus: "none",
						isFreePreview: false,
						isRequired: true,
					},
				],
			},
		]);
		setSelectedLessonRef({ modId, lessonId });
		setNewModuleTitle("");
	}

	function moveModule(index: number, direction: -1 | 1) {
		const target = index + direction;
		if (target < 0 || target >= modules.length) return;
		setModules((prev) => {
			const copy = [...prev];
			const [moved] = copy.splice(index, 1);
			if (moved) copy.splice(target, 0, moved);
			return copy;
		});
	}

	function updateModule(modId: string, patch: Partial<ModuleItem>) {
		setModules((prev) =>
			prev.map((m) => (m.id === modId ? { ...m, ...patch } : m)),
		);
	}

	function addLesson(modId: string) {
		const lessonId = `les-${Date.now()}`;
		setModules((prev) =>
			prev.map((m) =>
				m.id === modId
					? {
							...m,
							lessons: [
								...m.lessons,
								{
									id: lessonId,
									title: `Lesson ${m.lessons.length + 1}: New Lesson`,
									type: "video",
									durationMinutes: 15,
									description: "",
									videoStatus: "none",
									isFreePreview: false,
									isRequired: true,
								},
							],
						}
					: m,
			),
		);
		setSelectedLessonRef({ modId, lessonId });
	}

	function updateLesson(
		modId: string,
		lessonId: string,
		patch: Partial<LessonItem>,
	) {
		setModules((prev) =>
			prev.map((m) =>
				m.id === modId
					? {
							...m,
							lessons: m.lessons.map((l) =>
								l.id === lessonId ? { ...l, ...patch } : l,
							),
						}
					: m,
			),
		);
	}

	function moveLesson(modId: string, index: number, direction: -1 | 1) {
		setModules((prev) =>
			prev.map((m) => {
				if (m.id !== modId) return m;
				const target = index + direction;
				if (target < 0 || target >= m.lessons.length) return m;
				const copy = [...m.lessons];
				const [moved] = copy.splice(index, 1);
				if (moved) copy.splice(target, 0, moved);
				return { ...m, lessons: copy };
			}),
		);
	}

	function removeLesson(modId: string, lessonId: string) {
		setModules((prev) =>
			prev.map((m) =>
				m.id === modId
					? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
					: m,
			),
		);
		if (
			selectedLessonRef?.modId === modId &&
			selectedLessonRef?.lessonId === lessonId
		) {
			setSelectedLessonRef(null);
		}
	}

	const navItems: {
		id: StudioSection;
		label: string;
		hint: string;
		icon: typeof BookOpen;
	}[] = [
		{
			id: "overview",
			label: "Overview & Cover",
			hint: "Title, cohort, thumbnail",
			icon: BookOpen,
		},
		{
			id: "curriculum",
			label: "Curriculum",
			hint: `${modules.length} mod · ${countCourseLessons(modules)} lessons`,
			icon: Layers,
		},
		{
			id: "settings",
			label: "Outcomes & Certificate",
			hint: certificateEnabled
				? `${completionThresholdPercent}% threshold`
				: "No certificate",
			icon: Award,
		},
	];

	return (
		<div className="space-y-6">
			{/* Top Sticky Header Bar */}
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
							{title.trim() || (course ? course.title : "Create New Course")}
						</h1>
						<span className="rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
							v{course?.versionNumber ?? 1} · {course?.status ?? "draft"}
						</span>
						{assignedCohort && (
							<span className="rounded-full border border-border-subtle bg-editorial px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
								{assignedCohort.name}
							</span>
						)}
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2.5">
					<Button
						type="button"
						variant="outline"
						onClick={() => handleSave(false)}
					>
						<Save className="mr-1.5 size-4" />
						Save Draft
					</Button>
					<Button type="button" variant="deep" onClick={() => handleSave(true)}>
						<CheckCircle2 className="mr-1.5 size-4" />
						{course ? "Publish Version" : "Publish Course"}
					</Button>
				</div>
			</div>

			{/* Clean Studio Shell: Focused Section Nav + Spacious Workspace */}
			<div className="grid gap-6 lg:grid-cols-12">
				{/* Left Section Rail (220px-ish = 3 cols on lg) */}
				<aside className="lg:col-span-3">
					<nav
						aria-label="Course studio sections"
						className="flex gap-2 overflow-x-auto rounded-xl border border-border-subtle bg-canvas p-2 lg:flex-col"
					>
						{navItems.map((item) => {
							const Icon = item.icon;
							const active = section === item.id;
							return (
								<button
									key={item.id}
									type="button"
									onClick={() => setSection(item.id)}
									className={`flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-3 text-left transition-colors cursor-pointer lg:w-full ${
										active
											? "bg-purple-deep text-white"
											: "text-ink hover:bg-editorial/70"
									}`}
								>
									<Icon
										className={`size-4 shrink-0 ${active ? "text-blush" : "text-purple-brand"}`}
									/>
									<div className="min-w-0">
										<p className="whitespace-nowrap text-sm font-semibold">
											{item.label}
										</p>
										<p
											className={`whitespace-nowrap text-[11px] ${active ? "text-white/75" : "text-ink-muted"}`}
										>
											{item.hint}
										</p>
									</div>
								</button>
							);
						})}
					</nav>

					{/* Live Course Card Mini-Preview on Desktop */}
					<div className="mt-5 hidden overflow-hidden rounded-xl border border-border-subtle bg-canvas lg:block">
						<div className="relative h-32 w-full bg-editorial">
							<img
								src={thumbnailUrl || "/images/hero-luxury-bright.jpg"}
								alt={title || "Course cover preview"}
								className="h-full w-full object-cover"
							/>
							<span className="absolute left-2.5 top-2.5 rounded-full bg-canvas/95 px-2 py-0.5 text-[10px] font-semibold text-ink">
								{level}
							</span>
						</div>
						<div className="space-y-1.5 p-4">
							<p className="line-clamp-2 text-sm font-bold text-ink">
								{title.trim() || "Untitled Course"}
							</p>
							<p className="text-xs text-ink-muted">{instructorName}</p>
							<p className="pt-1 font-mono text-[11px] text-purple-brand">
								{modules.length} modules · {countCourseLessons(modules)} lessons
								· {formatTotalCourseDuration(modules)}
							</p>
						</div>
					</div>
				</aside>

				{/* Right Main Workspace (9 cols on lg) */}
				<div className="lg:col-span-9">
					{/* ============ SECTION 1: OVERVIEW & COVER ============ */}
					{section === "overview" && (
						<div className="space-y-6 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-4">
								<h2 className="text-lg font-bold text-ink">
									Course Overview &amp; Cover Media
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Assign this course to a cohort, upload its thumbnail, and set
									its title and instructor details.
								</p>
							</div>

							<div className="grid gap-5 sm:grid-cols-2">
								<div className="space-y-1.5 sm:col-span-2">
									<Label htmlFor="studio-cohort">Belongs to Cohort</Label>
									<select
										id="studio-cohort"
										value={cohortId}
										onChange={(e) => setCohortId(e.target.value)}
										className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
									>
										<option value="">Unassigned (Standalone Draft)</option>
										{cohorts.map((ch) => (
											<option key={ch.id} value={ch.id}>
												{ch.name} ({ch.durationLabel})
											</option>
										))}
									</select>
								</div>

								<div className="space-y-1.5 sm:col-span-2">
									<Label htmlFor="studio-title">Course Title *</Label>
									<Input
										id="studio-title"
										value={title}
										onChange={(e) => setTitle(e.target.value)}
										placeholder="e.g. Executive Corporate Event Production"
									/>
								</div>

								<div className="space-y-1.5 sm:col-span-2">
									<Label htmlFor="studio-subtitle">Short Subtitle</Label>
									<Input
										id="studio-subtitle"
										value={subtitle}
										onChange={(e) => setSubtitle(e.target.value)}
										placeholder="One clear sentence describing the transformation learners get"
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="studio-cat">Category</Label>
									<Input
										id="studio-cat"
										value={category}
										onChange={(e) => setCategory(e.target.value)}
										placeholder="e.g. Weddings, Bespoke Baking"
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="studio-level">Difficulty Level</Label>
									<select
										id="studio-level"
										value={level}
										onChange={(e) => setLevel(e.target.value as CourseLevel)}
										className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
									>
										<option value="All Levels">All Levels</option>
										<option value="Beginner">Beginner</option>
										<option value="Intermediate">Intermediate</option>
										<option value="Advanced">Advanced</option>
									</select>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="studio-inst">Instructor Name</Label>
									<Input
										id="studio-inst"
										value={instructorName}
										onChange={(e) => setInstructorName(e.target.value)}
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="studio-inst-role">Instructor Role</Label>
									<Input
										id="studio-inst-role"
										value={instructorRole}
										onChange={(e) => setInstructorRole(e.target.value)}
									/>
								</div>

								<div className="space-y-1.5 sm:col-span-2">
									<Label htmlFor="studio-summary">Course Description</Label>
									<Textarea
										id="studio-summary"
										rows={4}
										value={summary}
										onChange={(e) => setSummary(e.target.value)}
										placeholder="Full description shown on the course detail page..."
									/>
								</div>

								<div className="sm:col-span-2">
									<MediaUploadField
										label="Course Cover Thumbnail"
										accept="image/jpeg,image/png,image/webp"
										currentPreviewUrl={thumbnailUrl || undefined}
										onFileSelected={(m) => setThumbnailUrl(m.previewUrl)}
										onClear={() => setThumbnailUrl("")}
									/>
								</div>
							</div>

							<div className="flex justify-end border-t border-border-subtle pt-4">
								<Button
									type="button"
									variant="deep"
									onClick={() => setSection("curriculum")}
								>
									Next: Build Modules &amp; Lessons →
								</Button>
							</div>
						</div>
					)}

					{/* ============ SECTION 2: CURRICULUM (MASTER-DETAIL) ============ */}
					{section === "curriculum" && (
						<div className="space-y-5">
							{/* Add Module Bar */}
							<div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
								<div>
									<h2 className="text-base font-bold text-ink">
										Course Curriculum (Modules &amp; Lessons)
									</h2>
									<p className="font-mono text-xs text-ink-muted">
										{modules.length} module(s) · {countCourseLessons(modules)}{" "}
										lesson(s) · {formatTotalCourseDuration(modules)} total
									</p>
								</div>
								<div className="flex flex-1 gap-2 sm:max-w-md">
									<Input
										value={newModuleTitle}
										onChange={(e) => setNewModuleTitle(e.target.value)}
										placeholder="New module title..."
										onKeyDown={(e) => {
											if (e.key === "Enter") {
												e.preventDefault();
												addModule();
											}
										}}
									/>
									<Button
										type="button"
										variant="deep"
										className="shrink-0"
										onClick={addModule}
									>
										<Plus className="mr-1.5 size-4" />
										Add Module
									</Button>
								</div>
							</div>

							{/* Master-Detail Split: Outline Left + Lesson Inspector Right */}
							<div className="grid gap-5 xl:grid-cols-12">
								{/* Left: Clean Modules & Lessons Outline */}
								<div className="space-y-3 xl:col-span-5">
									{modules.map((mod, modIndex) => (
										<div
											key={mod.id}
											className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
										>
											{/* Module Header */}
											<div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-editorial/60 px-3.5 py-2.5">
												<input
													value={mod.title}
													onChange={(e) =>
														updateModule(mod.id, { title: e.target.value })
													}
													aria-label="Module title"
													className="min-w-0 flex-1 bg-transparent text-sm font-bold text-ink focus:outline-none"
												/>
												<div className="flex shrink-0 items-center gap-1">
													<button
														type="button"
														disabled={modIndex === 0}
														onClick={() => moveModule(modIndex, -1)}
														aria-label="Move module up"
														className="inline-flex size-7 items-center justify-center rounded border border-border-subtle bg-canvas text-ink disabled:opacity-35 cursor-pointer"
													>
														<ArrowUp className="size-3" />
													</button>
													<button
														type="button"
														disabled={modIndex === modules.length - 1}
														onClick={() => moveModule(modIndex, 1)}
														aria-label="Move module down"
														className="inline-flex size-7 items-center justify-center rounded border border-border-subtle bg-canvas text-ink disabled:opacity-35 cursor-pointer"
													>
														<ArrowDown className="size-3" />
													</button>
													<button
														type="button"
														onClick={() => setModuleToDelete(mod)}
														aria-label="Delete module"
														className="inline-flex size-7 items-center justify-center rounded border border-border-subtle bg-canvas text-ink-muted hover:text-rose-700 cursor-pointer"
													>
														<Trash2 className="size-3" />
													</button>
												</div>
											</div>

											{/* Lessons under this Module */}
											<div className="divide-y divide-border-subtle/70">
												{mod.lessons.map((lesson, lessonIndex) => {
													const isSelected =
														selectedLessonRef?.modId === mod.id &&
														selectedLessonRef?.lessonId === lesson.id;
													const Icon = LESSON_TYPE_META[lesson.type].icon;
													return (
														<div
															key={lesson.id}
															className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
																isSelected
																	? "bg-blush/60"
																	: "hover:bg-editorial/40"
															}`}
														>
															<button
																type="button"
																onClick={() =>
																	setSelectedLessonRef({
																		modId: mod.id,
																		lessonId: lesson.id,
																	})
																}
																className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
															>
																<Icon
																	className={`size-4 shrink-0 ${
																		isSelected
																			? "text-purple-deep"
																			: "text-purple-brand"
																	}`}
																/>
																<div className="min-w-0 flex-1">
																	<p className="truncate text-xs font-semibold text-ink">
																		{modIndex + 1}.{lessonIndex + 1}{" "}
																		{lesson.title}
																	</p>
																	<p className="mt-0.5 font-mono text-[10px] text-ink-muted">
																		{lesson.durationMinutes}m ·{" "}
																		{LESSON_TYPE_META[lesson.type].short}
																		{lesson.type === "video" &&
																			(lesson.videoStatus === "ready_720p"
																				? " · 720p Ready"
																				: lesson.videoStatus === "uploaded"
																					? " · Queued"
																					: " · No video")}
																	</p>
																</div>
															</button>

															<div className="flex shrink-0 items-center gap-0.5">
																<button
																	type="button"
																	disabled={lessonIndex === 0}
																	onClick={() =>
																		moveLesson(mod.id, lessonIndex, -1)
																	}
																	aria-label="Move lesson up"
																	className="inline-flex size-6 items-center justify-center rounded text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
																>
																	<ArrowUp className="size-3" />
																</button>
																<button
																	type="button"
																	disabled={
																		lessonIndex === mod.lessons.length - 1
																	}
																	onClick={() =>
																		moveLesson(mod.id, lessonIndex, 1)
																	}
																	aria-label="Move lesson down"
																	className="inline-flex size-6 items-center justify-center rounded text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
																>
																	<ArrowDown className="size-3" />
																</button>
															</div>
														</div>
													);
												})}
											</div>

											{/* Add Lesson Footer */}
											<div className="border-t border-border-subtle bg-canvas px-3 py-2">
												<button
													type="button"
													onClick={() => addLesson(mod.id)}
													className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border-subtle py-1.5 text-xs font-semibold text-purple-brand hover:border-purple-deep hover:bg-blush/30 cursor-pointer"
												>
													<Plus className="size-3.5" />
													Add Lesson
												</button>
											</div>
										</div>
									))}
								</div>

								{/* Right: Dedicated Lesson Inspector */}
								<div className="xl:col-span-7">
									{selectedModule && selectedLesson ? (
										<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
											<div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
												<div>
													<p className="font-mono text-[11px] uppercase tracking-wider text-purple-brand">
														{selectedModule.title}
													</p>
													<h3 className="mt-0.5 text-lg font-bold text-ink">
														Edit Lesson Content
													</h3>
												</div>
												<button
													type="button"
													onClick={() =>
														removeLesson(selectedModule.id, selectedLesson.id)
													}
													className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:border-rose-300 hover:text-rose-700 cursor-pointer"
												>
													<Trash2 className="size-3.5" />
													Delete Lesson
												</button>
											</div>

											{/* Lesson Format Selector Pills */}
											<div className="space-y-1.5">
												<Label>Lesson Format</Label>
												<div className="grid grid-cols-3 gap-2">
													{(["video", "reading", "assignment"] as const).map(
														(t) => {
															const Icon = LESSON_TYPE_META[t].icon;
															const active = selectedLesson.type === t;
															return (
																<button
																	key={t}
																	type="button"
																	onClick={() =>
																		updateLesson(
																			selectedModule.id,
																			selectedLesson.id,
																			{ type: t },
																		)
																	}
																	className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
																		active
																			? "border-purple-deep bg-purple-deep text-white"
																			: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
																	}`}
																>
																	<Icon className="size-3.5" />
																	{LESSON_TYPE_META[t].short}
																</button>
															);
														},
													)}
												</div>
											</div>

											<div className="grid gap-4 sm:grid-cols-3">
												<div className="space-y-1.5 sm:col-span-2">
													<Label htmlFor="les-title">Lesson Title *</Label>
													<Input
														id="les-title"
														value={selectedLesson.title}
														onChange={(e) =>
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{ title: e.target.value },
															)
														}
													/>
												</div>
												<div className="space-y-1.5">
													<Label htmlFor="les-dur">Duration (min)</Label>
													<Input
														id="les-dur"
														type="number"
														min="1"
														value={selectedLesson.durationMinutes}
														onChange={(e) =>
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{
																	durationMinutes: Math.max(
																		1,
																		Number(e.target.value) || 1,
																	),
																},
															)
														}
													/>
												</div>
											</div>

											<div className="space-y-1.5">
												<Label htmlFor="les-notes">
													Lesson Notes &amp; Instructions
												</Label>
												<Textarea
													id="les-notes"
													rows={3}
													value={selectedLesson.description}
													onChange={(e) =>
														updateLesson(selectedModule.id, selectedLesson.id, {
															description: e.target.value,
														})
													}
													placeholder="Key takeaways, steps, or assignment prompt..."
												/>
											</div>

											{selectedLesson.type === "video" && (
												<div className="space-y-3">
													{selectedLesson.videoFileName && (
														<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/50 px-4 py-3">
															<div className="flex min-w-0 items-center gap-3">
																<span
																	className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${
																		selectedLesson.videoStatus === "ready_720p"
																			? "bg-emerald-100 text-emerald-700"
																			: "bg-blush text-purple-deep"
																	}`}
																>
																	{selectedLesson.videoStatus ===
																	"ready_720p" ? (
																		<CheckCircle2 className="size-4" />
																	) : (
																		<Clock className="size-4" />
																	)}
																</span>
																<div className="min-w-0">
																	<p className="truncate text-sm font-semibold text-ink">
																		{selectedLesson.videoFileName}
																	</p>
																	<p className="font-mono text-[11px] text-purple-brand">
																		{selectedLesson.videoStatus === "ready_720p"
																			? "720p HLS Ready · Private Signed Stream"
																			: "Uploading / Processing 720p HLS"}
																	</p>
																</div>
															</div>
															<Button
																type="button"
																size="sm"
																variant="outline"
																onClick={() =>
																	updateLesson(
																		selectedModule.id,
																		selectedLesson.id,
																		{
																			videoAssetId: undefined,
																			videoFileName: undefined,
																			videoPreviewUrl: undefined,
																			videoStatus: "none",
																		},
																	)
																}
															>
																<Trash2 className="mr-1.5 size-3.5" />
																Detach Video
															</Button>
														</div>
													)}

													<ResumableVideoUploader
														key={selectedLesson.id}
														remainingQuotaBytes={10 * 1024 * 1024 * 1024}
														lockedBucket="private_source"
														accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/*"
														multiple={false}
														title="Lesson Video Upload (Private 720p HLS)"
														subtitle="Resumable 8 MiB chunked upload directly to Cloudflare R2 (nachee-source) with Pause, Resume, offline recovery, and live FFprobe → 720p HLS transcoding."
														onUploadStarted={(info) => {
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{
																	videoFileName: info.filename,
																	videoPreviewUrl: info.previewUrl,
																	videoStatus: "uploaded",
																},
															);
														}}
														onVideoReady={(asset) => {
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{
																	videoAssetId: asset.id,
																	videoFileName: asset.filename,
																	videoPreviewUrl: asset.previewUrl,
																	videoStatus: "ready_720p",
																},
															);
														}}
													/>
												</div>
											)}

											<div className="space-y-1.5">
												<Label htmlFor="les-res">
													Optional Companion Worksheet / PDF
												</Label>
												<Input
													id="les-res"
													value={selectedLesson.resourceFileName ?? ""}
													onChange={(e) =>
														updateLesson(selectedModule.id, selectedLesson.id, {
															resourceFileName: e.target.value || undefined,
														})
													}
													placeholder="e.g. Run-of-Show-Checklist.pdf"
												/>
											</div>

											<div className="flex flex-wrap gap-6 border-t border-border-subtle pt-4">
												<label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
													<input
														type="checkbox"
														checked={selectedLesson.isFreePreview}
														onChange={(e) =>
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{ isFreePreview: e.target.checked },
															)
														}
														className="size-4 accent-purple-deep"
													/>
													Allow Free Preview
												</label>
												<label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
													<input
														type="checkbox"
														checked={selectedLesson.isRequired}
														onChange={(e) =>
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{ isRequired: e.target.checked },
															)
														}
														className="size-4 accent-purple-deep"
													/>
													Required for Completion Certificate
												</label>
											</div>
										</div>
									) : (
										<div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle bg-canvas p-8 text-center">
											<Layers className="size-8 text-ink-muted" />
											<p className="mt-3 text-sm font-semibold text-ink">
												Select a lesson on the left to edit it
											</p>
											<p className="mt-1 text-xs text-ink-secondary">
												Or click <strong>Add Lesson</strong> under any module to
												create a new video, reading, or assignment.
											</p>
										</div>
									)}
								</div>
							</div>
						</div>
					)}

					{/* ============ SECTION 3: OUTCOMES & CERTIFICATE ============ */}
					{section === "settings" && (
						<div className="space-y-6 rounded-xl border border-border-subtle bg-canvas p-6">
							<div className="border-b border-border-subtle pb-4">
								<h2 className="text-lg font-bold text-ink">
									Learning Outcomes &amp; Certification
								</h2>
								<p className="mt-0.5 text-xs text-ink-muted">
									Highlight key skills learners will gain and configure
									automatic certificate issuance.
								</p>
							</div>

							<div className="space-y-3">
								<Label>What Learners Will Master</Label>
								<div className="space-y-2">
									{learningOutcomes.map((outcome) => (
										<div
											key={outcome}
											className="flex items-center gap-2.5 rounded-lg border border-border-subtle bg-editorial/40 px-3.5 py-2.5 text-sm text-ink"
										>
											<Check className="size-4 shrink-0 text-purple-brand" />
											<span className="flex-1">{outcome}</span>
											<button
												type="button"
												aria-label="Remove outcome"
												onClick={() =>
													setLearningOutcomes((prev) =>
														prev.filter((item) => item !== outcome),
													)
												}
												className="text-ink-muted hover:text-rose-700 cursor-pointer"
											>
												<Trash2 className="size-4" />
											</button>
										</div>
									))}
								</div>
								<div className="flex gap-2 pt-1">
									<Input
										value={newOutcome}
										onChange={(e) => setNewOutcome(e.target.value)}
										placeholder="Add a learning outcome..."
										onKeyDown={(e) => {
											if (e.key === "Enter") {
												e.preventDefault();
												if (newOutcome.trim()) {
													setLearningOutcomes((prev) => [
														...prev,
														newOutcome.trim(),
													]);
													setNewOutcome("");
												}
											}
										}}
									/>
									<Button
										type="button"
										variant="outline"
										onClick={() => {
											if (!newOutcome.trim()) return;
											setLearningOutcomes((prev) => [
												...prev,
												newOutcome.trim(),
											]);
											setNewOutcome("");
										}}
									>
										Add
									</Button>
								</div>
							</div>

							<div className="space-y-4 border-t border-border-subtle pt-5">
								<label className="flex items-start justify-between gap-4 rounded-lg border border-border-subtle bg-editorial/40 p-4 text-sm font-medium text-ink cursor-pointer">
									<div>
										<span>Issue Verified Completion Certificate</span>
										<p className="mt-0.5 text-xs font-normal text-ink-secondary">
											Automatically generate a private PDF certificate with a
											unique verification code once learners meet the completion
											threshold.
										</p>
									</div>
									<input
										type="checkbox"
										checked={certificateEnabled}
										onChange={(e) => setCertificateEnabled(e.target.checked)}
										className="mt-1 size-4 shrink-0 accent-purple-deep"
									/>
								</label>

								{certificateEnabled && (
									<div className="max-w-xs space-y-1.5">
										<Label htmlFor="cert-threshold">
											Required Completion Threshold (%)
										</Label>
										<Input
											id="cert-threshold"
											type="number"
											min="50"
											max="100"
											value={completionThresholdPercent}
											onChange={(e) =>
												setCompletionThresholdPercent(
													Math.min(
														100,
														Math.max(50, Number(e.target.value) || 85),
													),
												)
											}
											className="font-mono"
										/>
									</div>
								)}
							</div>
						</div>
					)}
				</div>
			</div>

			<ConfirmDialog
				open={Boolean(moduleToDelete)}
				onOpenChange={(open) => {
					if (!open) setModuleToDelete(null);
				}}
				title="Delete Module?"
				description={`Remove "${moduleToDelete?.title ?? ""}" and all ${moduleToDelete?.lessons.length ?? 0} lesson(s) inside it?`}
				confirmLabel="Delete Module"
				tone="destructive"
				onConfirm={() => {
					if (moduleToDelete) {
						setModules((prev) =>
							prev.filter((m) => m.id !== moduleToDelete.id),
						);
						if (selectedLessonRef?.modId === moduleToDelete.id) {
							setSelectedLessonRef(null);
						}
						toast.success(`Deleted module "${moduleToDelete.title}".`);
						setModuleToDelete(null);
					}
				}}
			/>
		</div>
	);
}
