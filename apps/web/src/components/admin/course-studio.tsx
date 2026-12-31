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
	ArrowRight,
	ArrowUp,
	Award,
	BookOpen,
	Check,
	CheckCircle2,
	ChevronDown,
	ClipboardList,
	Clock,
	FileText,
	Film,
	Layers,
	Paperclip,
	Plus,
	Save,
	Subtitles,
	Trash2,
	Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { ResumableVideoUploader } from "@/components/admin/resumable-video-uploader";
import { prepareCaptionFile } from "@/lib/video-metadata";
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

function formatFileSize(bytes?: number): string {
	if (!bytes) return "";
	if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
	return `${Math.max(1, Math.round(bytes / 1024))} KB`;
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

	const [collapsedModuleIds, setCollapsedModuleIds] = useState<string[]>([]);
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
	const [replacingLessonId, setReplacingLessonId] = useState<string | null>(
		null,
	);
	const [captionDragActive, setCaptionDragActive] = useState(false);
	const [resourceDragActive, setResourceDragActive] = useState(false);
	const captionFileInputRef = useRef<HTMLInputElement | null>(null);
	const resourceFileInputRef = useRef<HTMLInputElement | null>(null);

	function attachWorksheetFile(file: File | undefined) {
		if (!file || !selectedModule || !selectedLesson) return;
		const MAX_WORKSHEET_BYTES = 25 * 1024 * 1024;
		if (file.size > MAX_WORKSHEET_BYTES) {
			toast.error(
				`"${file.name}" exceeds the 25 MB companion worksheet limit.`,
			);
			return;
		}
		const previewUrl = URL.createObjectURL(file);
		updateLesson(selectedModule.id, selectedLesson.id, {
			resourceFileName: file.name,
			resourcePreviewUrl: previewUrl,
			resourceSizeBytes: file.size,
		});
		toast.success(`Attached worksheet "${file.name}".`);
	}

	const assignedCohort = cohorts.find((c) => c.id === cohortId);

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

	function toggleModuleCollapsed(modId: string) {
		setCollapsedModuleIds((prev) =>
			prev.includes(modId)
				? prev.filter((item) => item !== modId)
				: [...prev, modId],
		);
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
		setCollapsedModuleIds((prev) => prev.filter((item) => item !== modId));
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

	const steps = [
		{
			id: "overview" as const,
			num: 1,
			label: "Overview & Cover",
			hint: "Title, cohort & cover",
			icon: BookOpen,
		},
		{
			id: "curriculum" as const,
			num: 2,
			label: "Modules & Lessons",
			hint: `${modules.length} mod · ${countCourseLessons(modules)} lessons`,
			icon: Layers,
		},
		{
			id: "settings" as const,
			num: 3,
			label: "Outcomes & Publish",
			hint: certificateEnabled
				? `${completionThresholdPercent}% certificate`
				: "No certificate",
			icon: Award,
		},
	];

	return (
		<div className="space-y-5">
			{/* Top Sticky Studio Bar */}
			<div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas/95 px-5 py-4 backdrop-blur-sm sm:px-6">
				<div className="min-w-0 space-y-1">
					<button
						type="button"
						onClick={onBack}
						className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline"
					>
						<ArrowLeft className="size-3.5" />
						Back to {assignedCohort ? assignedCohort.name : "Cohorts"}
					</button>
					<div className="flex flex-wrap items-center gap-2.5">
						<h1 className="text-heading-card truncate text-xl text-ink sm:text-2xl">
							{title.trim() || (course ? course.title : "Create New Course")}
						</h1>
						<span className="rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
							v{course?.versionNumber ?? 1} · {course?.status ?? "draft"}
						</span>
						<span className="hidden font-mono text-xs text-ink-muted sm:inline">
							{formatTotalCourseDuration(modules)} total
						</span>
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

			{/* Sleek Horizontal 3-Step Top Bar (Zero 4-Column Squeeze!) */}
			<nav
				aria-label="Course studio steps"
				className="grid gap-3 sm:grid-cols-3"
			>
				{steps.map((step) => {
					const Icon = step.icon;
					const active = section === step.id;
					return (
						<button
							key={step.id}
							type="button"
							onClick={() => setSection(step.id)}
							className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
								active
									? "border-purple-deep bg-purple-deep text-white shadow-sm"
									: "border-border-subtle bg-canvas text-ink hover:border-purple-brand/40"
							}`}
						>
							<span
								className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${
									active
										? "bg-white/15 text-blush"
										: "bg-editorial text-purple-brand"
								}`}
							>
								<Icon className="size-4" />
							</span>
							<div className="min-w-0">
								<p className="truncate text-sm font-bold">
									{step.num}. {step.label}
								</p>
								<p
									className={`truncate text-xs ${
										active ? "text-white/75" : "text-ink-muted"
									}`}
								>
									{step.hint}
								</p>
							</div>
						</button>
					);
				})}
			</nav>

			{/* ============ STEP 1: OVERVIEW & COVER ============ */}
			{section === "overview" && (
				<div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-border-subtle bg-canvas p-6">
					<div className="border-b border-border-subtle pb-4">
						<h2 className="text-lg font-bold text-ink">
							Course Overview &amp; Cover Media
						</h2>
						<p className="mt-0.5 text-xs text-ink-muted">
							Assign this course to a cohort, set its title and instructor, and
							upload its cover thumbnail.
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
								<option value="">Unassigned (Course Library)</option>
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
							<span>Next: Modules &amp; Lessons</span>
							<ArrowRight className="ml-1.5 size-4" />
						</Button>
					</div>
				</div>
			)}

			{/* ============ STEP 2: FULL-WIDTH MODULES & LESSONS (40% / 60%) ============ */}
			{section === "curriculum" && (
				<div className="space-y-5">
					{/* Add Module Bar */}
					<div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<h2 className="text-base font-bold text-ink">
								Modules &amp; Lessons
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

					{/* Spacious Full-Width Master-Detail: 40% Left Tree + 60% Right Lesson Editor */}
					<div className="grid gap-6 lg:grid-cols-12">
						{/* Left (40% = 5 cols): Collapsible Modules -> Lessons Tree */}
						<div className="space-y-3 lg:col-span-5">
							{modules.map((mod, modIndex) => {
								const isCollapsed = collapsedModuleIds.includes(mod.id);
								return (
									<div
										key={mod.id}
										className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
									>
										{/* Module Header */}
										<div className="flex items-center gap-2 border-b border-border-subtle bg-editorial/60 px-3.5 py-2.5">
											<button
												type="button"
												onClick={() => toggleModuleCollapsed(mod.id)}
												aria-label={
													isCollapsed ? "Expand module" : "Collapse module"
												}
												className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink-muted hover:text-ink"
											>
												<ChevronDown
													className={`size-4 transition-transform ${
														isCollapsed ? "-rotate-90" : ""
													}`}
												/>
											</button>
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
													className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border-subtle bg-canvas text-ink disabled:opacity-35"
												>
													<ArrowUp className="size-3" />
												</button>
												<button
													type="button"
													disabled={modIndex === modules.length - 1}
													onClick={() => moveModule(modIndex, 1)}
													aria-label="Move module down"
													className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border-subtle bg-canvas text-ink disabled:opacity-35"
												>
													<ArrowDown className="size-3" />
												</button>
												<button
													type="button"
													onClick={() => setModuleToDelete(mod)}
													aria-label="Delete module"
													className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border-subtle bg-canvas text-ink-muted hover:text-rose-700"
												>
													<Trash2 className="size-3" />
												</button>
											</div>
										</div>

										{!isCollapsed && (
											<>
												<div className="divide-y divide-border-subtle/70">
													{mod.lessons.map((lesson, lessonIndex) => {
														const isSelected =
															selectedLessonRef?.modId === mod.id &&
															selectedLessonRef?.lessonId === lesson.id;
														const Icon = LESSON_TYPE_META[lesson.type].icon;
														return (
															<div
																key={lesson.id}
																className={`flex items-center justify-between gap-2 px-3.5 py-3 transition-colors ${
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
																	className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left"
																>
																	<Icon
																		className={`mt-0.5 size-4 shrink-0 ${
																			isSelected
																				? "text-purple-deep"
																				: "text-purple-brand"
																		}`}
																	/>
																	<div className="min-w-0 flex-1">
																		<p className="truncate text-sm font-semibold text-ink">
																			{modIndex + 1}.{lessonIndex + 1}{" "}
																			{lesson.title}
																		</p>
																		<div className="mt-1 flex flex-wrap items-center gap-1.5">
																			<span className="font-mono text-[11px] text-ink-muted">
																				{lesson.durationMinutes}m ·{" "}
																				{LESSON_TYPE_META[lesson.type].short}
																			</span>
																			{lesson.type === "video" && (
																				<span
																					className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
																						lesson.videoStatus === "ready_720p"
																							? "bg-emerald-50 text-emerald-700"
																							: lesson.videoStatus ===
																									"uploaded"
																								? "bg-purple-100 text-purple-deep"
																								: "bg-editorial text-ink-muted"
																					}`}
																				>
																					{lesson.videoStatus === "ready_720p"
																						? "Video Ready"
																						: lesson.videoStatus === "uploaded"
																							? "Uploaded"
																							: "Draft"}
																				</span>
																			)}
																			{lesson.isFreePreview && (
																				<span className="rounded-full bg-blush px-2 py-0.5 font-mono text-[10px] font-semibold text-purple-deep">
																					Free Preview
																				</span>
																			)}
																		</div>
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
																		className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-ink-muted hover:text-ink disabled:opacity-30"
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
																		className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-ink-muted hover:text-ink disabled:opacity-30"
																	>
																		<ArrowDown className="size-3" />
																	</button>
																</div>
															</div>
														);
													})}
												</div>

												<div className="border-t border-border-subtle bg-canvas px-3 py-2">
													<button
														type="button"
														onClick={() => addLesson(mod.id)}
														className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-border-subtle py-1.5 text-xs font-semibold text-purple-brand hover:border-purple-deep hover:bg-blush/30"
													>
														<Plus className="size-3.5" />
														Add Lesson
													</button>
												</div>
											</>
										)}
									</div>
								);
							})}
						</div>

						{/* Right (60% = 7 cols): Spacious Lesson Editor */}
						<div className="lg:col-span-7">
							{selectedModule && selectedLesson ? (
								<div className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
									<div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
										<div>
											<p className="font-mono text-[11px] uppercase tracking-wider text-purple-brand">
												{selectedModule.title}
											</p>
											<h3 className="mt-0.5 text-lg font-bold text-ink">
												Lesson Editor
											</h3>
										</div>
										<button
											type="button"
											onClick={() =>
												removeLesson(selectedModule.id, selectedLesson.id)
											}
											className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:border-rose-300 hover:text-rose-700"
										>
											<Trash2 className="size-3.5" />
											Delete Lesson
										</button>
									</div>

									{/* Lesson Format Selector */}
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
															className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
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

									<div className="grid gap-4 sm:grid-cols-4">
										<div className="space-y-1.5 sm:col-span-3">
											<Label htmlFor="les-title">Lesson Title *</Label>
											<Input
												id="les-title"
												value={selectedLesson.title}
												onChange={(e) =>
													updateLesson(selectedModule.id, selectedLesson.id, {
														title: e.target.value,
													})
												}
											/>
										</div>
										<div className="space-y-1.5">
											<Label htmlFor="les-dur">Duration (m)</Label>
											<Input
												id="les-dur"
												type="number"
												min="1"
												value={selectedLesson.durationMinutes}
												onChange={(e) =>
													updateLesson(selectedModule.id, selectedLesson.id, {
														durationMinutes: Math.max(
															1,
															Number(e.target.value) || 1,
														),
													})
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

									{/* Single-Focus Lesson Video Experience (Unified Playable Card OR Focused Uploader) */}
									{selectedLesson.type === "video" && (
										<div className="space-y-3">
											{selectedLesson.videoStatus === "ready_720p" &&
											selectedLesson.videoFileName &&
											replacingLessonId !== selectedLesson.id ? (
												<div className="overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-xs">
													<div className="relative aspect-video w-full bg-[#12091C]">
														{selectedLesson.videoPreviewUrl ? (
															<video
																key={selectedLesson.videoPreviewUrl}
																src={selectedLesson.videoPreviewUrl}
																poster={selectedLesson.videoPosterUrl}
																controls
																playsInline
																controlsList="nodownload"
																className="h-full w-full object-cover"
															>
																<track
																	kind="captions"
																	label="English"
																	srcLang="en"
																	src={selectedLesson.captionsUrl}
																	default={Boolean(selectedLesson.captionsUrl)}
																/>
															</video>
														) : selectedLesson.videoPosterUrl ? (
															<img
																src={selectedLesson.videoPosterUrl}
																alt={selectedLesson.videoFileName}
																className="h-full w-full object-cover"
															/>
														) : (
															<div className="flex h-full w-full items-center justify-center text-white/70">
																<Film className="size-10 text-pink-brand" />
															</div>
														)}
														<span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/95 px-3 py-1 font-mono text-[11px] font-semibold text-white shadow-sm">
															<CheckCircle2 className="size-3.5" />
															720p HLS Ready
														</span>
													</div>

													<div className="flex flex-wrap items-center justify-between gap-3 p-4">
														<div className="min-w-0">
															<p className="truncate text-sm font-bold text-ink">
																{selectedLesson.videoFileName}
															</p>
															<p className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
																<span className="inline-flex items-center gap-1">
																	<Clock className="size-3 text-purple-brand" />
																	{selectedLesson.durationMinutes} min
																</span>
																<span>·</span>
																<span>Private Signed Stream</span>
															</p>
														</div>
														<div className="flex shrink-0 items-center gap-2">
															<Button
																type="button"
																size="sm"
																variant="outline"
																onClick={() =>
																	setReplacingLessonId(selectedLesson.id)
																}
															>
																<Upload className="mr-1.5 size-3.5" />
																Replace Video
															</Button>
															<Button
																type="button"
																size="sm"
																variant="outline"
																onClick={() => {
																	updateLesson(
																		selectedModule.id,
																		selectedLesson.id,
																		{
																			videoAssetId: undefined,
																			videoFileName: undefined,
																			videoPreviewUrl: undefined,
																			videoPosterUrl: undefined,
																			videoStatus: "none",
																		},
																	);
																	setReplacingLessonId(null);
																}}
															>
																<Trash2 className="mr-1.5 size-3.5" />
																Detach
															</Button>
														</div>
													</div>
												</div>
											) : (
												<div className="space-y-2">
													{replacingLessonId === selectedLesson.id && (
														<div className="flex items-center justify-between text-xs text-ink-muted">
															<span>
																Select a replacement video for this lesson
															</span>
															<button
																type="button"
																onClick={() => setReplacingLessonId(null)}
																className="cursor-pointer font-semibold text-purple-brand hover:underline"
															>
																Cancel Replace
															</button>
														</div>
													)}
													<ResumableVideoUploader
														key={`${selectedLesson.id}-${replacingLessonId === selectedLesson.id ? "replace" : "fresh"}`}
														compact
														remainingQuotaBytes={10 * 1024 * 1024 * 1024}
														lockedBucket="private_source"
														accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/*"
														multiple={false}
														title="Lesson Video (Private 720p HLS)"
														subtitle="8 MiB resumable chunks to Cloudflare R2 with Pause, Resume & live FFprobe → 720p HLS progress."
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
														onMetadataExtracted={(meta) => {
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{
																	...(meta.posterUrl
																		? { videoPosterUrl: meta.posterUrl }
																		: {}),
																	...(meta.durationMinutes > 0
																		? { durationMinutes: meta.durationMinutes }
																		: {}),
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
																	...(asset.posterUrl
																		? { videoPosterUrl: asset.posterUrl }
																		: {}),
																	...(asset.durationMinutes
																		? {
																				durationMinutes: asset.durationMinutes,
																			}
																		: {}),
																	videoStatus: "ready_720p",
																},
															);
															setReplacingLessonId(null);
														}}
													/>
												</div>
											)}
										</div>
									)}

									{/* Captions / Subtitles (.vtt / .srt) Uploader for Video Lessons */}
									{selectedLesson.type === "video" && (
										<div className="space-y-2">
											<Label>
												Captions / Subtitles (.vtt or .srt · Optional)
											</Label>
											<input
												ref={captionFileInputRef}
												type="file"
												accept=".vtt,.srt,text/vtt"
												className="hidden"
												onChange={async (e) => {
													const file = e.target.files?.[0];
													if (!file) return;
													const prepared = await prepareCaptionFile(file);
													updateLesson(selectedModule.id, selectedLesson.id, {
														captionsFileName: prepared.fileName,
														captionsUrl: prepared.vttUrl,
														captionsCueCount: prepared.cueCount,
													});
													toast.success(
														prepared.convertedFromSrt
															? `Converted "${file.name}" to WebVTT (${prepared.cueCount} cues).`
															: `Attached WebVTT captions "${prepared.fileName}" (${prepared.cueCount} cues).`,
													);
													e.target.value = "";
												}}
											/>

											{selectedLesson.captionsFileName ? (
												<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/40 px-4 py-3">
													<div className="flex min-w-0 items-center gap-3">
														<span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-blush text-purple-deep">
															<Subtitles className="size-4" />
														</span>
														<div className="min-w-0">
															<p className="truncate text-sm font-semibold text-ink">
																{selectedLesson.captionsFileName}
															</p>
															<p className="font-mono text-[11px] text-purple-brand">
																English · WebVTT
																{typeof selectedLesson.captionsCueCount ===
																"number"
																	? ` · ${selectedLesson.captionsCueCount} cues`
																	: ""}
															</p>
														</div>
													</div>
													<div className="flex items-center gap-2">
														<Button
															type="button"
															size="sm"
															variant="outline"
															onClick={() =>
																captionFileInputRef.current?.click()
															}
														>
															Replace
														</Button>
														<button
															type="button"
															onClick={() =>
																updateLesson(
																	selectedModule.id,
																	selectedLesson.id,
																	{
																		captionsFileName: undefined,
																		captionsUrl: undefined,
																		captionsCueCount: undefined,
																	},
																)
															}
															aria-label="Remove captions"
															className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:border-rose-300 hover:text-rose-700"
														>
															<Trash2 className="size-3.5" />
														</button>
													</div>
												</div>
											) : (
												<button
													type="button"
													onClick={() => captionFileInputRef.current?.click()}
													onDragOver={(e) => {
														e.preventDefault();
														setCaptionDragActive(true);
													}}
													onDragLeave={() => setCaptionDragActive(false)}
													onDrop={async (e) => {
														e.preventDefault();
														setCaptionDragActive(false);
														const file = e.dataTransfer.files?.[0];
														if (!file) return;
														if (
															!file.name.toLowerCase().endsWith(".vtt") &&
															!file.name.toLowerCase().endsWith(".srt")
														) {
															toast.error(
																"Please drop a .vtt or .srt subtitle file.",
															);
															return;
														}
														const prepared = await prepareCaptionFile(file);
														updateLesson(selectedModule.id, selectedLesson.id, {
															captionsFileName: prepared.fileName,
															captionsUrl: prepared.vttUrl,
															captionsCueCount: prepared.cueCount,
														});
														toast.success(
															prepared.convertedFromSrt
																? `Converted "${file.name}" to WebVTT (${prepared.cueCount} cues).`
																: `Attached WebVTT captions "${prepared.fileName}" (${prepared.cueCount} cues).`,
														);
													}}
													className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 text-left transition-colors ${
														captionDragActive
															? "border-purple-deep bg-blush/40"
															: "border-border-subtle bg-editorial/30 hover:border-purple-brand hover:bg-editorial/60"
													}`}
												>
													<div className="flex items-center gap-3">
														<span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-purple-deep ring-1 ring-border-subtle">
															<Subtitles className="size-4" />
														</span>
														<div>
															<p className="text-xs font-semibold text-ink">
																Drop captions file here, or click to browse
															</p>
															<p className="text-[11px] text-ink-muted">
																WebVTT (.vtt) or SubRip (.srt — auto-converted
																to WebVTT)
															</p>
														</div>
													</div>
													<span className="shrink-0 rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs font-semibold text-purple-deep">
														Upload CC
													</span>
												</button>
											)}
										</div>
									)}

									{/* Real PDF / Companion Worksheet Drag-and-Drop File Upload (25 MB cap) */}
									<div className="space-y-2">
										<Label>
											Companion Worksheet / PDF (Optional · Max 25 MB)
										</Label>
										<input
											ref={resourceFileInputRef}
											type="file"
											accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,application/pdf"
											className="hidden"
											onChange={(e) => {
												attachWorksheetFile(e.target.files?.[0]);
												e.target.value = "";
											}}
										/>

										{selectedLesson.resourceFileName ? (
											<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/40 px-4 py-3">
												<div className="flex min-w-0 items-center gap-3">
													<span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-blush text-purple-deep">
														<Paperclip className="size-4" />
													</span>
													<div className="min-w-0">
														<p className="truncate text-sm font-semibold text-ink">
															{selectedLesson.resourceFileName}
														</p>
														<p className="font-mono text-[11px] text-ink-muted">
															Downloadable learner resource
															{selectedLesson.resourceSizeBytes
																? ` · ${formatFileSize(selectedLesson.resourceSizeBytes)}`
																: ""}
														</p>
													</div>
												</div>
												<div className="flex items-center gap-2">
													<Button
														type="button"
														size="sm"
														variant="outline"
														onClick={() =>
															resourceFileInputRef.current?.click()
														}
													>
														Replace
													</Button>
													<button
														type="button"
														onClick={() =>
															updateLesson(
																selectedModule.id,
																selectedLesson.id,
																{
																	resourceFileName: undefined,
																	resourcePreviewUrl: undefined,
																	resourceSizeBytes: undefined,
																},
															)
														}
														aria-label="Remove worksheet"
														className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:border-rose-300 hover:text-rose-700"
													>
														<Trash2 className="size-3.5" />
													</button>
												</div>
											</div>
										) : (
											<button
												type="button"
												onClick={() => resourceFileInputRef.current?.click()}
												onDragOver={(e) => {
													e.preventDefault();
													setResourceDragActive(true);
												}}
												onDragLeave={() => setResourceDragActive(false)}
												onDrop={(e) => {
													e.preventDefault();
													setResourceDragActive(false);
													attachWorksheetFile(e.dataTransfer.files?.[0]);
												}}
												className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 text-left transition-colors ${
													resourceDragActive
														? "border-purple-deep bg-blush/40"
														: "border-border-subtle bg-editorial/30 hover:border-purple-brand hover:bg-editorial/60"
												}`}
											>
												<div className="flex items-center gap-3">
													<span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-purple-deep ring-1 ring-border-subtle">
														<Upload className="size-4" />
													</span>
													<div>
														<p className="text-xs font-semibold text-ink">
															Drop PDF checklist or workbook here, or browse
														</p>
														<p className="text-[11px] text-ink-muted">
															PDF, DOCX, XLSX, or ZIP · Up to 25 MB
														</p>
													</div>
												</div>
												<span className="shrink-0 rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs font-semibold text-purple-deep">
													Browse
												</span>
											</button>
										)}
									</div>

									{/* Clean Toggles */}
									<div className="grid gap-3 border-t border-border-subtle pt-4 sm:grid-cols-2">
										<label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/35 px-4 py-3 text-xs font-semibold text-ink">
											<div>
												<span>Allow Free Preview</span>
												<p className="mt-0.5 text-[11px] font-normal text-ink-muted">
													Watchable before enrollment
												</p>
											</div>
											<input
												type="checkbox"
												checked={selectedLesson.isFreePreview}
												onChange={(e) =>
													updateLesson(selectedModule.id, selectedLesson.id, {
														isFreePreview: e.target.checked,
													})
												}
												className="size-4 shrink-0 accent-purple-deep"
											/>
										</label>

										<label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/35 px-4 py-3 text-xs font-semibold text-ink">
											<div>
												<span>Required for Certificate</span>
												<p className="mt-0.5 text-[11px] font-normal text-ink-muted">
													Counts toward completion %
												</p>
											</div>
											<input
												type="checkbox"
												checked={selectedLesson.isRequired}
												onChange={(e) =>
													updateLesson(selectedModule.id, selectedLesson.id, {
														isRequired: e.target.checked,
													})
												}
												className="size-4 shrink-0 accent-purple-deep"
											/>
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

			{/* ============ STEP 3: OUTCOMES & PUBLISH ============ */}
			{section === "settings" && (
				<div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-border-subtle bg-canvas p-6">
					<div className="border-b border-border-subtle pb-4">
						<h2 className="text-lg font-bold text-ink">
							Learning Outcomes &amp; Certification
						</h2>
						<p className="mt-0.5 text-xs text-ink-muted">
							Highlight key skills learners will gain and configure automatic
							certificate issuance.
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
										className="cursor-pointer text-ink-muted hover:text-rose-700"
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
									setLearningOutcomes((prev) => [...prev, newOutcome.trim()]);
									setNewOutcome("");
								}}
							>
								Add
							</Button>
						</div>
					</div>

					<div className="space-y-4 border-t border-border-subtle pt-5">
						<label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-border-subtle bg-editorial/40 p-4 text-sm font-medium text-ink">
							<div>
								<span>Issue Verified Completion Certificate</span>
								<p className="mt-0.5 text-xs font-normal text-ink-secondary">
									Automatically generate a private PDF certificate with a unique
									verification code once learners meet the completion threshold.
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
											Math.min(100, Math.max(50, Number(e.target.value) || 85)),
										)
									}
									className="font-mono"
								/>
							</div>
						)}
					</div>

					<div className="flex items-center justify-between border-t border-border-subtle pt-4">
						<Button
							type="button"
							variant="outline"
							onClick={() => setSection("curriculum")}
						>
							<ArrowLeft className="mr-1.5 size-4" />
							Back to Modules &amp; Lessons
						</Button>
						<div className="flex items-center gap-2.5">
							<Button
								type="button"
								variant="outline"
								onClick={() => handleSave(false)}
							>
								<Save className="mr-1.5 size-4" />
								Save Draft
							</Button>
							<Button
								type="button"
								variant="deep"
								onClick={() => handleSave(true)}
							>
								<CheckCircle2 className="mr-1.5 size-4" />
								{course ? "Publish Version" : "Publish Course"}
							</Button>
						</div>
					</div>
				</div>
			)}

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
