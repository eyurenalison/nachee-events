import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	Input,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	BookOpen,
	Calendar,
	Clock,
	Edit3,
	Layers,
	LayoutGrid,
	List,
	MoreHorizontal,
	Plus,
	Search,
	Trash2,
	Users,
} from "lucide-react";
import { useState } from "react";
import { CohortEditor } from "@/components/admin/cohort-editor";
import { CohortWizard } from "@/components/admin/cohort-wizard";
import { CourseStudio } from "@/components/admin/course-studio";
import { formatMinorCurrency } from "@/components/checkout/checkout-flow";
import { syncCohortToApi, syncCourseToApi } from "@/lib/courses-api";
import {
	type CohortRecord,
	type CourseRecord,
	countCourseLessons,
	formatTotalCourseDuration,
	useCoursesStore,
} from "@/stores/courses-store";

type ActiveView =
	| { mode: "list" }
	| { mode: "cohort-editor"; cohortId: string | null }
	| {
			mode: "course-studio";
			courseId: string | null;
			defaultCohortId?: string;
			returnToCohortId?: string;
	  };

function formatSeatLabel(ch: CohortRecord): string {
	if (ch.capacity === null) {
		return `${ch.seatsReserved} enrolled · Unlimited`;
	}
	return `${ch.seatsReserved} / ${ch.capacity} seats`;
}

function AdminCoursesPage() {
	const {
		cohorts,
		courses,
		upsertCohort,
		deleteCohort,
		setCohortStatus,
		upsertCourse,
		deleteCourse,
		assignCourseToCohort,
		reorderCourseInCohort,
	} = useCoursesStore();

	const [tab, setTab] = useState<"cohorts" | "courses">("cohorts");
	const [layoutMode, setLayoutMode] = useState<"cards" | "table">("cards");
	const [view, setView] = useState<ActiveView>({ mode: "list" });
	const [search, setSearch] = useState("");
	const [cohortFilter, setCohortFilter] = useState("all");
	const [cohortToDelete, setCohortToDelete] = useState<CohortRecord | null>(
		null,
	);
	const [courseToDelete, setCourseToDelete] = useState<CourseRecord | null>(
		null,
	);

	const totalEnrolled = cohorts.reduce((sum, ch) => sum + ch.seatsReserved, 0);
	const openCohortsCount = cohorts.filter(
		(ch) => ch.status === "enrolling" || ch.status === "in_progress",
	).length;
	const publishedCoursesCount = courses.filter(
		(c) => c.status === "published",
	).length;

	const filteredCohorts = cohorts.filter((ch) => {
		if (!search.trim()) return true;
		const q = search.toLowerCase();
		return (
			ch.name.toLowerCase().includes(q) ||
			ch.durationLabel.toLowerCase().includes(q) ||
			ch.deliveryMode.toLowerCase().includes(q)
		);
	});

	const filteredCourses = courses.filter((crs) => {
		const matchesCohort =
			cohortFilter === "all" ||
			(cohortFilter === "unassigned"
				? !crs.cohortId
				: crs.cohortId === cohortFilter);
		if (!matchesCohort) return false;
		if (!search.trim()) return true;
		const q = search.toLowerCase();
		return (
			crs.title.toLowerCase().includes(q) ||
			crs.instructorName.toLowerCase().includes(q) ||
			crs.category.toLowerCase().includes(q)
		);
	});

	const cohortsPage = usePagination(filteredCohorts, 6);
	const coursesPage = usePagination(filteredCourses, 6);

	if (view.mode === "cohort-editor") {
		if (!view.cohortId) {
			return (
				<CohortWizard
					allCourses={courses}
					onCancel={() => setView({ mode: "list" })}
					onComplete={(saved, attachedCourseIds, nextAction) => {
						upsertCohort(saved);
						for (const courseId of attachedCourseIds) {
							assignCourseToCohort(courseId, saved.id);
						}
						const linkedCourse = courses.find((c) =>
							attachedCourseIds.includes(c.id),
						);
						void syncCohortToApi(saved, linkedCourse).then((synced) => {
							if (synced?.serverCohortId) {
								upsertCohort({
									...saved,
									serverCohortId: synced.serverCohortId,
								});
								toast.success(
									`Cohort "${saved.name}" synced to live database.`,
								);
							}
						});
						toast.success(`Created cohort "${saved.name}".`);
						if (nextAction === "create-course") {
							setView({
								mode: "course-studio",
								courseId: null,
								defaultCohortId: saved.id,
								returnToCohortId: saved.id,
							});
						} else {
							setView({ mode: "cohort-editor", cohortId: saved.id });
						}
					}}
				/>
			);
		}
		const activeCohort = cohorts.find((c) => c.id === view.cohortId) ?? null;
		return (
			<CohortEditor
				cohort={activeCohort}
				allCourses={courses}
				onBack={() => setView({ mode: "list" })}
				onSave={(saved) => {
					upsertCohort(saved);
					const linkedCourse = courses.find((c) => c.cohortId === saved.id);
					void syncCohortToApi(saved, linkedCourse).then((synced) => {
						if (synced?.serverCohortId) {
							upsertCohort({ ...saved, serverCohortId: synced.serverCohortId });
							toast.success(`"${saved.name}" synced to live database.`);
						}
					});
					setView({ mode: "list" });
				}}
				onCreateCourseInCohort={(cohortId) => {
					setView({
						mode: "course-studio",
						courseId: null,
						defaultCohortId: cohortId,
						returnToCohortId: cohortId,
					});
				}}
				onEditCourse={(course) => {
					setView({
						mode: "course-studio",
						courseId: course.id,
						returnToCohortId: view.cohortId ?? undefined,
					});
				}}
				onAssignCourse={(courseId, cohortId) => {
					assignCourseToCohort(courseId, cohortId);
				}}
				onReorderCourse={(cohortId, courseId, direction) => {
					reorderCourseInCohort(cohortId, courseId, direction);
				}}
			/>
		);
	}

	if (view.mode === "course-studio") {
		const activeCourse = view.courseId
			? (courses.find((c) => c.id === view.courseId) ?? null)
			: null;
		const handleExitCourseStudio = () => {
			if (view.returnToCohortId) {
				setView({
					mode: "cohort-editor",
					cohortId: view.returnToCohortId,
				});
			} else {
				setView({ mode: "list" });
			}
		};
		return (
			<CourseStudio
				course={activeCourse}
				defaultCohortId={view.defaultCohortId}
				cohorts={cohorts}
				onBack={handleExitCourseStudio}
				onSave={(saved, publishNewVersion) => {
					upsertCourse(saved, publishNewVersion);
					void syncCourseToApi(saved, publishNewVersion).then((synced) => {
						if (synced?.serverCourseId) {
							const updatedCourse = {
								...saved,
								serverCourseId: synced.serverCourseId,
								serverVersionId: synced.serverVersionId ?? undefined,
							};
							upsertCourse(updatedCourse, false);
							const parentCohort = cohorts.find(
								(ch) => ch.id === saved.cohortId,
							);
							if (parentCohort && !parentCohort.serverCohortId) {
								void syncCohortToApi(parentCohort, updatedCourse).then(
									(cohortSync) => {
										if (cohortSync?.serverCohortId) {
											upsertCohort({
												...parentCohort,
												serverCohortId: cohortSync.serverCohortId,
											});
										}
									},
								);
							}
							toast.success(
								`"${saved.title}" persisted to live database & Courses site.`,
							);
						}
					});
					handleExitCourseStudio();
				}}
			/>
		);
	}

	return (
		<div className="space-y-6">
			{/* Top Header — Single Clear Primary CTA (+ Create Cohort) */}
			<div className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-6 md:flex-row md:items-center">
				<div className="max-w-xl">
					<p className="text-mono-meta text-purple-brand">
						Cohort-First Learning Studio
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Cohorts &amp; Curriculum
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Create a cohort with its schedule and tuition, then build or attach
						courses, modules, and private 720p HD lessons inside it.
					</p>
				</div>
				<div className="flex shrink-0 flex-wrap items-center gap-2.5">
					<Button
						type="button"
						variant="deep"
						className="whitespace-nowrap"
						onClick={() => setView({ mode: "cohort-editor", cohortId: null })}
					>
						<Plus className="mr-1.5 size-4" />
						Create Cohort
					</Button>
				</div>
			</div>

			{/* Quick-Glance Summary Strip */}
			<div className="grid gap-4 sm:grid-cols-3">
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Active Cohorts</p>
					<p className="mt-1 font-display text-2xl font-bold text-ink">
						{openCohortsCount}
						<span className="ml-1.5 text-xs font-normal text-ink-muted">
							of {cohorts.length} total
						</span>
					</p>
				</div>
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Published Courses</p>
					<p className="mt-1 font-display text-2xl font-bold text-ink">
						{publishedCoursesCount}
						<span className="ml-1.5 text-xs font-normal text-ink-muted">
							of {courses.length} total
						</span>
					</p>
				</div>
				<div className="rounded-xl border border-border-subtle bg-canvas p-4">
					<p className="text-mono-meta text-ink-muted">Enrolled Learners</p>
					<p className="mt-1 font-display text-2xl font-bold text-purple-deep">
						{totalEnrolled}
						<span className="ml-1.5 text-xs font-normal text-ink-muted">
							across active cohorts
						</span>
					</p>
				</div>
			</div>

			{/* Clean 2-Tier Navigation: Tabs on Row 1, Controls on Row 2 (Zero awkward wrapping) */}
			<div className="space-y-4">
				<div className="flex items-center gap-2 border-b border-border-subtle">
					<button
						type="button"
						onClick={() => {
							setTab("cohorts");
							setSearch("");
						}}
						className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors cursor-pointer ${
							tab === "cohorts"
								? "border-purple-deep text-purple-deep"
								: "border-transparent text-ink-muted hover:text-ink"
						}`}
					>
						<Calendar className="size-4" />
						Cohorts ({cohorts.length})
					</button>
					<button
						type="button"
						onClick={() => {
							setTab("courses");
							setSearch("");
						}}
						className={`inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors cursor-pointer ${
							tab === "courses"
								? "border-purple-deep text-purple-deep"
								: "border-transparent text-ink-muted hover:text-ink"
						}`}
					>
						<BookOpen className="size-4" />
						Course Library ({courses.length})
					</button>
				</div>

				{/* Single-Row Unified Toolbar */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-1 flex-wrap items-center gap-2.5">
						<div className="relative w-full sm:max-w-xs">
							<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
							<Input
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder={
									tab === "cohorts"
										? "Search cohorts..."
										: "Search course library..."
								}
								className="h-10 rounded-lg pl-9 text-sm"
							/>
						</div>

						{tab === "courses" && (
							<>
								<select
									aria-label="Filter courses by cohort"
									value={cohortFilter}
									onChange={(e) => setCohortFilter(e.target.value)}
									className="h-10 rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value="all">All Cohorts</option>
									{cohorts.map((ch) => (
										<option key={ch.id} value={ch.id}>
											{ch.name}
										</option>
									))}
									<option value="unassigned">Unassigned Courses</option>
								</select>
								<Button
									type="button"
									size="sm"
									variant="outline"
									onClick={() =>
										setView({ mode: "course-studio", courseId: null })
									}
								>
									<Plus className="mr-1.5 size-3.5" />
									New Standalone Course
								</Button>
							</>
						)}
					</div>

					<fieldset
						className="inline-flex shrink-0 self-start rounded-lg border border-border-subtle bg-canvas p-1 sm:self-auto"
						aria-label="Switch layout"
					>
						<button
							type="button"
							onClick={() => setLayoutMode("cards")}
							aria-label="Card grid view"
							className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
								layoutMode === "cards"
									? "bg-purple-deep text-white"
									: "text-ink-muted hover:text-ink"
							}`}
						>
							<LayoutGrid className="size-3.5" />
							Cards
						</button>
						<button
							type="button"
							onClick={() => setLayoutMode("table")}
							aria-label="Table view"
							className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
								layoutMode === "table"
									? "bg-purple-deep text-white"
									: "text-ink-muted hover:text-ink"
							}`}
						>
							<List className="size-3.5" />
							Table
						</button>
					</fieldset>
				</div>
			</div>

			{/* ================= COHORTS TAB ================= */}
			{tab === "cohorts" &&
				(cohortsPage.pageItems.length === 0 ? (
					<div className="rounded-xl border border-border-subtle bg-canvas p-12 text-center">
						<Calendar className="mx-auto size-9 text-ink-muted" />
						<p className="mt-3 text-base font-semibold text-ink">
							No cohorts found
						</p>
						<p className="mt-1 text-sm text-ink-secondary">
							Create your first cohort to organize courses, duration, tuition,
							and enrollment dates.
						</p>
						<Button
							type="button"
							variant="deep"
							className="mt-4"
							onClick={() => setView({ mode: "cohort-editor", cohortId: null })}
						>
							<Plus className="mr-1.5 size-4" />
							Create Cohort
						</Button>
					</div>
				) : layoutMode === "cards" ? (
					<div className="space-y-4">
						<div className="grid gap-5 md:grid-cols-2">
							{cohortsPage.pageItems.map((ch) => {
								const included = courses.filter((c) => c.cohortId === ch.id);
								return (
									<article
										key={ch.id}
										className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-canvas transition-colors hover:border-purple-brand/50"
									>
										<div className="relative h-44 w-full overflow-hidden bg-editorial">
											<img
												src={ch.thumbnailUrl}
												alt={ch.name}
												className="h-full w-full object-cover"
											/>
											<div className="absolute left-3 top-3 flex flex-wrap gap-2">
												<span className="rounded-full bg-purple-deep px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
													{ch.status.replace("_", " ")}
												</span>
												<span className="rounded-full bg-canvas/95 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
													{ch.durationLabel}
												</span>
											</div>
											<div className="absolute right-3 top-3">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${ch.name}`}
															className="inline-flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas/95 text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() =>
																setView({
																	mode: "cohort-editor",
																	cohortId: ch.id,
																})
															}
														>
															<Edit3 className="mr-2 size-3.5" />
															Edit Cohort &amp; Courses
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() =>
																setView({
																	mode: "course-studio",
																	courseId: null,
																	defaultCohortId: ch.id,
																	returnToCohortId: ch.id,
																})
															}
														>
															<Plus className="mr-2 size-3.5" />
															Add Course to Cohort
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() => {
																const nextStatus =
																	ch.status === "enrolling"
																		? "in_progress"
																		: "enrolling";
																setCohortStatus(ch.id, nextStatus);
																toast.success(
																	`Cohort marked as ${nextStatus.replace("_", " ")}.`,
																);
															}}
														>
															{ch.status === "enrolling"
																? "Close Enrollment"
																: "Re-open Enrollment"}
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															className="text-rose-700"
															onSelect={() => setCohortToDelete(ch)}
														>
															<Trash2 className="mr-2 size-3.5" />
															Delete Cohort
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</div>
										</div>

										<div className="flex flex-1 flex-col p-5">
											<div className="flex items-start justify-between gap-3">
												<div className="min-w-0">
													<button
														type="button"
														onClick={() =>
															setView({
																mode: "cohort-editor",
																cohortId: ch.id,
															})
														}
														className="text-left font-display text-lg font-bold leading-snug text-ink hover:text-purple-deep cursor-pointer"
													>
														{ch.name}
													</button>
													<p className="mt-1 text-xs text-ink-muted">
														{ch.deliveryMode} · {ch.startDate} to {ch.endDate}
													</p>
												</div>
												<p className="shrink-0 font-mono text-base font-bold text-purple-deep">
													{formatMinorCurrency(ch.priceMinor, ch.currency)}
												</p>
											</div>

											<p className="mt-3 line-clamp-2 text-sm text-ink-secondary">
												{ch.description}
											</p>

											<div className="mt-4 space-y-2 border-t border-border-subtle pt-4">
												<p className="text-mono-meta text-ink-muted">
													Courses Inside ({included.length})
												</p>
												{included.length === 0 ? (
													<p className="text-xs italic text-ink-muted">
														No courses assigned yet
													</p>
												) : (
													<div className="space-y-1.5">
														{included.map((c) => (
															<button
																key={c.id}
																type="button"
																onClick={() =>
																	setView({
																		mode: "course-studio",
																		courseId: c.id,
																		returnToCohortId: ch.id,
																	})
																}
																className="flex w-full items-center justify-between gap-2 rounded-lg border border-border-subtle bg-editorial/40 px-3 py-2 text-left text-xs hover:border-purple-deep cursor-pointer"
															>
																<span className="truncate font-semibold text-ink">
																	{c.title}
																</span>
																<span className="shrink-0 font-mono text-[11px] text-purple-brand">
																	v{c.versionNumber} (immutable)
																</span>
															</button>
														))}
													</div>
												)}
											</div>

											<div className="mt-auto flex items-center justify-between gap-3 pt-5">
												<span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
													<Users className="size-3.5 text-purple-brand" />
													{formatSeatLabel(ch)}
												</span>
												<Button
													type="button"
													size="sm"
													variant="deep"
													onClick={() =>
														setView({
															mode: "cohort-editor",
															cohortId: ch.id,
														})
													}
												>
													Open Workspace
												</Button>
											</div>
										</div>
									</article>
								);
							})}
						</div>
						<div className="rounded-xl border border-border-subtle bg-canvas">
							<PaginationBar
								page={cohortsPage.page}
								totalItems={cohortsPage.totalItems}
								pageSize={cohortsPage.pageSize}
								onPageChange={cohortsPage.setPage}
								itemLabel="cohorts"
							/>
						</div>
					</div>
				) : (
					<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[920px] table-fixed text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="w-[36%] px-5 py-3.5">Cohort</th>
										<th className="w-[20%] px-5 py-3.5">
											Duration &amp; Dates
										</th>
										<th className="w-[14%] px-5 py-3.5">Courses</th>
										<th className="w-[16%] px-5 py-3.5">Tuition &amp; Seats</th>
										<th className="w-[10%] px-5 py-3.5">Status</th>
										<th className="w-[72px] px-5 py-3.5 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{cohortsPage.pageItems.map((ch) => {
										const included = courses.filter(
											(c) => c.cohortId === ch.id,
										);
										return (
											<tr key={ch.id} className="hover:bg-editorial/40">
												<td className="px-5 py-4 align-middle">
													<div className="flex items-center gap-3.5">
														<img
															src={ch.thumbnailUrl}
															alt={ch.name}
															className="h-12 w-20 shrink-0 rounded-md border border-border-subtle object-cover"
														/>
														<div className="min-w-0 flex-1">
															<button
																type="button"
																onClick={() =>
																	setView({
																		mode: "cohort-editor",
																		cohortId: ch.id,
																	})
																}
																className="line-clamp-2 w-full text-left font-semibold leading-snug text-ink hover:text-purple-deep cursor-pointer"
															>
																{ch.name}
															</button>
															<p className="mt-0.5 truncate text-xs text-ink-muted">
																{ch.deliveryMode}
															</p>
														</div>
													</div>
												</td>
												<td className="px-5 py-4 align-middle">
													<p className="inline-flex items-center gap-1.5 font-medium text-ink">
														<Clock className="size-3.5 shrink-0 text-purple-brand" />
														{ch.durationLabel}
													</p>
													<p className="mt-0.5 font-mono text-xs text-ink-muted">
														{ch.startDate} → {ch.endDate}
													</p>
												</td>
												<td className="px-5 py-4 align-middle">
													<p className="font-semibold text-ink">
														{included.length} course
														{included.length === 1 ? "" : "s"}
													</p>
													{included[0] && (
														<p className="mt-0.5 font-mono text-[11px] text-purple-brand">
															v{included[0].versionNumber} (immutable)
														</p>
													)}
												</td>
												<td className="px-5 py-4 align-middle">
													<p className="font-mono font-semibold text-ink">
														{formatMinorCurrency(ch.priceMinor, ch.currency)}
													</p>
													<p className="mt-0.5 text-xs text-ink-muted">
														{formatSeatLabel(ch)}
													</p>
												</td>
												<td className="px-5 py-4 align-middle">
													<span className="inline-block rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
														{ch.status.replace("_", " ")}
													</span>
												</td>
												<td className="px-5 py-4 text-right align-middle">
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<button
																type="button"
																aria-label={`Actions for ${ch.name}`}
																className="inline-flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
															>
																<MoreHorizontal className="size-4" />
															</button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															<DropdownMenuItem
																onSelect={() =>
																	setView({
																		mode: "cohort-editor",
																		cohortId: ch.id,
																	})
																}
															>
																<Edit3 className="mr-2 size-3.5" />
																Edit Cohort &amp; Courses
															</DropdownMenuItem>
															<DropdownMenuItem
																onSelect={() =>
																	setView({
																		mode: "course-studio",
																		courseId: null,
																		defaultCohortId: ch.id,
																		returnToCohortId: ch.id,
																	})
																}
															>
																<Plus className="mr-2 size-3.5" />
																Add Course to Cohort
															</DropdownMenuItem>
															<DropdownMenuItem
																onSelect={() => {
																	const nextStatus =
																		ch.status === "enrolling"
																			? "in_progress"
																			: "enrolling";
																	setCohortStatus(ch.id, nextStatus);
																	toast.success(
																		`Cohort marked as ${nextStatus.replace("_", " ")}.`,
																	);
																}}
															>
																{ch.status === "enrolling"
																	? "Close Enrollment"
																	: "Re-open Enrollment"}
															</DropdownMenuItem>
															<DropdownMenuSeparator />
															<DropdownMenuItem
																className="text-rose-700"
																onSelect={() => setCohortToDelete(ch)}
															>
																<Trash2 className="mr-2 size-3.5" />
																Delete Cohort
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
						<PaginationBar
							page={cohortsPage.page}
							totalItems={cohortsPage.totalItems}
							pageSize={cohortsPage.pageSize}
							onPageChange={cohortsPage.setPage}
							itemLabel="cohorts"
						/>
					</div>
				))}

			{/* ================= COURSES TAB ================= */}
			{tab === "courses" &&
				(coursesPage.pageItems.length === 0 ? (
					<div className="rounded-xl border border-border-subtle bg-canvas p-12 text-center">
						<BookOpen className="mx-auto size-9 text-ink-muted" />
						<p className="mt-3 text-base font-semibold text-ink">
							No courses match your filter
						</p>
						<p className="mt-1 text-sm text-ink-secondary">
							Create a course with thumbnail, modules, and video lessons and
							assign it to a cohort.
						</p>
						<Button
							type="button"
							variant="deep"
							className="mt-4"
							onClick={() => setView({ mode: "course-studio", courseId: null })}
						>
							<Plus className="mr-1.5 size-4" />
							Create Course
						</Button>
					</div>
				) : layoutMode === "cards" ? (
					<div className="space-y-4">
						<div className="grid gap-5 md:grid-cols-2">
							{coursesPage.pageItems.map((c) => {
								const parentCohort = cohorts.find((ch) => ch.id === c.cohortId);
								return (
									<article
										key={c.id}
										className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-canvas transition-colors hover:border-purple-brand/50"
									>
										<div className="relative h-44 w-full overflow-hidden bg-editorial">
											<img
												src={c.thumbnailUrl}
												alt={c.title}
												className="h-full w-full object-cover"
											/>
											<div className="absolute left-3 top-3 flex flex-wrap gap-2">
												<span className="rounded-full bg-purple-deep px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
													{c.status} · v{c.versionNumber}
												</span>
												<span className="rounded-full bg-canvas/95 px-2.5 py-1 text-[11px] font-semibold text-ink">
													{c.level}
												</span>
											</div>
											<div className="absolute right-3 top-3">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${c.title}`}
															className="inline-flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas/95 text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() =>
																setView({
																	mode: "course-studio",
																	courseId: c.id,
																})
															}
														>
															<Edit3 className="mr-2 size-3.5" />
															Open Course Studio
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															className="text-rose-700"
															onSelect={() => setCourseToDelete(c)}
														>
															<Trash2 className="mr-2 size-3.5" />
															Delete Course
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</div>
										</div>

										<div className="flex flex-1 flex-col p-5">
											<button
												type="button"
												onClick={() =>
													setView({
														mode: "course-studio",
														courseId: c.id,
													})
												}
												className="text-left font-display text-lg font-bold leading-snug text-ink hover:text-purple-deep cursor-pointer"
											>
												{c.title}
											</button>
											<p className="mt-1 text-xs text-ink-muted">
												{c.instructorName} · {c.category}
											</p>
											<p className="mt-2.5 line-clamp-2 text-sm text-ink-secondary">
												{c.summary}
											</p>

											<div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4 text-xs text-ink-secondary">
												<span className="inline-flex items-center gap-1.5 font-medium text-ink">
													<Layers className="size-3.5 text-purple-brand" />
													{c.modules.length} module(s) ·{" "}
													{countCourseLessons(c.modules)} lesson(s)
												</span>
												<span className="inline-flex items-center gap-1 font-mono text-ink-muted">
													<Clock className="size-3.5" />
													{formatTotalCourseDuration(c.modules)}
												</span>
											</div>

											<div className="mt-auto flex items-center justify-between gap-3 pt-4">
												{parentCohort ? (
													<button
														type="button"
														onClick={() =>
															setView({
																mode: "cohort-editor",
																cohortId: parentCohort.id,
															})
														}
														className="truncate text-left text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
													>
														Cohort: {parentCohort.name}
													</button>
												) : (
													<span className="text-xs italic text-ink-muted">
														Unassigned to cohort
													</span>
												)}
												<Button
													type="button"
													size="sm"
													variant="outline"
													className="shrink-0"
													onClick={() =>
														setView({
															mode: "course-studio",
															courseId: c.id,
														})
													}
												>
													Edit Curriculum
												</Button>
											</div>
										</div>
									</article>
								);
							})}
						</div>
						<div className="rounded-xl border border-border-subtle bg-canvas">
							<PaginationBar
								page={coursesPage.page}
								totalItems={coursesPage.totalItems}
								pageSize={coursesPage.pageSize}
								onPageChange={coursesPage.setPage}
								itemLabel="courses"
							/>
						</div>
					</div>
				) : (
					<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[900px] table-fixed text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="w-[38%] px-5 py-3.5">Course</th>
										<th className="w-[24%] px-5 py-3.5">Cohort</th>
										<th className="w-[18%] px-5 py-3.5">Curriculum</th>
										<th className="w-[12%] px-5 py-3.5">Status</th>
										<th className="w-[72px] px-5 py-3.5 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{coursesPage.pageItems.map((c) => {
										const parentCohort = cohorts.find(
											(ch) => ch.id === c.cohortId,
										);
										return (
											<tr key={c.id} className="hover:bg-editorial/40">
												<td className="px-5 py-4 align-middle">
													<div className="flex items-center gap-3.5">
														<img
															src={c.thumbnailUrl}
															alt={c.title}
															className="h-12 w-20 shrink-0 rounded-md border border-border-subtle object-cover"
														/>
														<div className="min-w-0 flex-1">
															<button
																type="button"
																onClick={() =>
																	setView({
																		mode: "course-studio",
																		courseId: c.id,
																	})
																}
																className="line-clamp-2 w-full text-left font-semibold leading-snug text-ink hover:text-purple-deep cursor-pointer"
															>
																{c.title}
															</button>
															<p className="mt-0.5 truncate text-xs text-ink-muted">
																{c.instructorName} · {c.level}
															</p>
														</div>
													</div>
												</td>
												<td className="px-5 py-4 align-middle">
													{parentCohort ? (
														<button
															type="button"
															onClick={() =>
																setView({
																	mode: "cohort-editor",
																	cohortId: parentCohort.id,
																})
															}
															className="line-clamp-2 w-full text-left text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
														>
															{parentCohort.name}
														</button>
													) : (
														<span className="text-xs italic text-ink-muted">
															Unassigned
														</span>
													)}
												</td>
												<td className="px-5 py-4 align-middle">
													<p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
														<Layers className="size-3.5 shrink-0 text-purple-brand" />
														{c.modules.length} mod ·{" "}
														{countCourseLessons(c.modules)} lessons
													</p>
													<p className="mt-0.5 font-mono text-[11px] text-ink-muted">
														{formatTotalCourseDuration(c.modules)} · v
														{c.versionNumber}
													</p>
												</td>
												<td className="px-5 py-4 align-middle">
													<span className="inline-block rounded-full bg-blush px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-purple-deep">
														{c.status}
													</span>
												</td>
												<td className="px-5 py-4 text-right align-middle">
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<button
																type="button"
																aria-label={`Actions for ${c.title}`}
																className="inline-flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
															>
																<MoreHorizontal className="size-4" />
															</button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															<DropdownMenuItem
																onSelect={() =>
																	setView({
																		mode: "course-studio",
																		courseId: c.id,
																	})
																}
															>
																<Edit3 className="mr-2 size-3.5" />
																Open Course Studio
															</DropdownMenuItem>
															<DropdownMenuSeparator />
															<DropdownMenuItem
																className="text-rose-700"
																onSelect={() => setCourseToDelete(c)}
															>
																<Trash2 className="mr-2 size-3.5" />
																Delete Course
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
						<PaginationBar
							page={coursesPage.page}
							totalItems={coursesPage.totalItems}
							pageSize={coursesPage.pageSize}
							onPageChange={coursesPage.setPage}
							itemLabel="courses"
						/>
					</div>
				))}

			{/* Confirm Delete Cohort */}
			<ConfirmDialog
				open={Boolean(cohortToDelete)}
				onOpenChange={(open) => {
					if (!open) setCohortToDelete(null);
				}}
				title="Delete Cohort?"
				description={`Delete "${cohortToDelete?.name ?? ""}"? Any courses assigned to it will remain saved as unassigned courses.`}
				confirmLabel="Delete Cohort"
				tone="destructive"
				onConfirm={() => {
					if (cohortToDelete) {
						deleteCohort(cohortToDelete.id);
						toast.success(`Deleted cohort "${cohortToDelete.name}".`);
						setCohortToDelete(null);
					}
				}}
			/>

			{/* Confirm Delete Course */}
			<ConfirmDialog
				open={Boolean(courseToDelete)}
				onOpenChange={(open) => {
					if (!open) setCourseToDelete(null);
				}}
				title="Delete Course?"
				description={`Permanently delete "${courseToDelete?.title ?? ""}" and all of its modules and lessons?`}
				confirmLabel="Delete Course"
				tone="destructive"
				onConfirm={() => {
					if (courseToDelete) {
						deleteCourse(courseToDelete.id);
						toast.success(`Deleted course "${courseToDelete.title}".`);
						setCourseToDelete(null);
					}
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/courses")({
	component: AdminCoursesPage,
});
