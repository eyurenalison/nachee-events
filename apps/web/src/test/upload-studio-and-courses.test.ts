import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	API_BASE_URL,
	buildFallbackWhatsAppUrl,
	getCoursesWebUrl,
} from "@/lib/api";
import {
	convertSrtToVtt,
	extractVideoMetadata,
	prepareCaptionFile,
} from "@/lib/video-metadata";
import {
	countCourseLessons,
	formatTotalCourseDuration,
	useCoursesStore,
} from "@/stores/courses-store";

describe("Video Metadata & Subtitle (.srt -> .vtt) Pipeline", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("converts SubRip (.srt) timestamps and CRLF line endings into valid WebVTT", () => {
		const srt = [
			"1",
			"00:00:01,250 --> 00:00:04,500",
			"Welcome to Nachee Events studio.",
			"",
			"2",
			"00:00:05,000 --> 00:00:08,750",
			"Today we engineer a 4-tier wedding cake.",
		].join("\r\n");

		const vtt = convertSrtToVtt(srt);
		expect(vtt.startsWith("WEBVTT\n\n")).toBe(true);
		expect(vtt).toContain("00:00:01.250 --> 00:00:04.500");
		expect(vtt).toContain("00:00:05.000 --> 00:00:08.750");
		expect(vtt).not.toContain(",250");
		expect(vtt).not.toContain("\r");
	});

	it("preserves already-valid WebVTT input without double-prefixing", () => {
		const rawVtt =
			"WEBVTT\n\n00:00:00.500 --> 00:00:03.000\nLuxury floral architecture.";
		expect(convertSrtToVtt(rawVtt)).toBe(rawVtt);
	});

	it("prepares .srt and .vtt caption files with cue counts and playable Blob URLs", async () => {
		const mockBlobUrl = "blob:http://localhost:5173/mock-vtt-1";
		vi.stubGlobal("URL", {
			...URL,
			createObjectURL: vi.fn(() => mockBlobUrl),
			revokeObjectURL: vi.fn(),
		});

		const srtContent =
			"1\n00:00:01,000 --> 00:00:03,000\nHello\n\n2\n00:00:04,000 --> 00:00:06,000\nWorld";
		const srtFile = new File([srtContent], "lesson-1.srt", {
			type: "application/x-subrip",
		});

		const preparedSrt = await prepareCaptionFile(srtFile);
		expect(preparedSrt.convertedFromSrt).toBe(true);
		expect(preparedSrt.fileName).toBe("lesson-1.vtt");
		expect(preparedSrt.cueCount).toBe(2);
		expect(preparedSrt.vttUrl).toBe(mockBlobUrl);

		const vttFile = new File(
			["WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nIntro"],
			"lesson-1.vtt",
			{ type: "text/vtt" },
		);
		const preparedVtt = await prepareCaptionFile(vttFile);
		expect(preparedVtt.convertedFromSrt).toBe(false);
		expect(preparedVtt.fileName).toBe("lesson-1.vtt");
		expect(preparedVtt.cueCount).toBe(1);
	});

	it("safely resolves fallback metadata for non-video files without hanging", async () => {
		const pdfFile = new File(["%PDF-1.4"], "worksheet.pdf", {
			type: "application/pdf",
		});
		const meta = await extractVideoMetadata(pdfFile);
		expect(meta.durationSeconds).toBe(0);
		expect(meta.durationMinutes).toBe(1);
		expect(meta.posterDataUrl).toBeNull();
	});
});

describe("Admin Courses & Cohorts Store (Studio Persistence & Reordering)", () => {
	it("persists lesson videoPosterUrl, captionsUrl, worksheet size, and bumps course version on publish", () => {
		const store = useCoursesStore.getState();
		const targetCourse = store.courses[0];
		expect(targetCourse).toBeDefined();
		if (!targetCourse) return;

		const initialVersion = targetCourse.versionNumber;
		const updatedModules = targetCourse.modules.map((mod, mIdx) =>
			mIdx === 0
				? {
						...mod,
						lessons: mod.lessons.map((les, lIdx) =>
							lIdx === 0
								? {
										...les,
										videoPosterUrl: "data:image/jpeg;base64,MOCKPOSTER",
										captionsFileName: "lesson-1.vtt",
										captionsUrl: "blob:mock-captions",
										captionsCueCount: 14,
										resourceFileName: "Run-Of-Show-Template.pdf",
										resourceSizeBytes: 2_400_000,
									}
								: les,
						),
					}
				: mod,
		);

		store.upsertCourse(
			{
				...targetCourse,
				modules: updatedModules,
			},
			true,
		);

		const saved = useCoursesStore
			.getState()
			.courses.find((c) => c.id === targetCourse.id);
		expect(saved?.versionNumber).toBe(initialVersion + 1);
		expect(saved?.status).toBe("published");
		const firstLesson = saved?.modules[0]?.lessons[0];
		expect(firstLesson?.videoPosterUrl).toBe(
			"data:image/jpeg;base64,MOCKPOSTER",
		);
		expect(firstLesson?.captionsUrl).toBe("blob:mock-captions");
		expect(firstLesson?.captionsCueCount).toBe(14);
		expect(firstLesson?.resourceSizeBytes).toBe(2_400_000);
	});

	it("reorders courses inside a cohort without affecting other cohorts", () => {
		const store = useCoursesStore.getState();
		const base = store.courses[0];
		expect(base).toBeDefined();
		if (!base) return;
		const cohortId = "coh-reorder-test";

		store.upsertCourse({
			...base,
			id: "crs-order-a",
			cohortId,
			slug: "course-a",
			title: "Course A",
		});
		store.upsertCourse({
			...base,
			id: "crs-order-b",
			cohortId,
			slug: "course-b",
			title: "Course B",
		});

		const beforeIds = useCoursesStore
			.getState()
			.courses.filter((c) => c.cohortId === cohortId)
			.map((c) => c.id);
		expect(beforeIds).toEqual(["crs-order-b", "crs-order-a"]);

		useCoursesStore
			.getState()
			.reorderCourseInCohort(cohortId, "crs-order-b", 1);

		const afterIds = useCoursesStore
			.getState()
			.courses.filter((c) => c.cohortId === cohortId)
			.map((c) => c.id);
		expect(afterIds).toEqual(["crs-order-a", "crs-order-b"]);
	});

	it("formats total course duration and counts lessons accurately", () => {
		const modules = [
			{
				id: "m1",
				title: "M1",
				description: "",
				releaseLabel: "Week 1",
				lessons: [
					{
						id: "l1",
						title: "L1",
						type: "video" as const,
						durationMinutes: 45,
						description: "",
						videoStatus: "ready_720p" as const,
						isFreePreview: true,
						isRequired: true,
					},
					{
						id: "l2",
						title: "L2",
						type: "video" as const,
						durationMinutes: 30,
						description: "",
						videoStatus: "none" as const,
						isFreePreview: false,
						isRequired: true,
					},
				],
			},
		];
		expect(countCourseLessons(modules)).toBe(2);
		expect(formatTotalCourseDuration(modules)).toBe("1h 15m");
	});
});

describe("Web API URL & WhatsApp Helpers", () => {
	it("normalizes API_BASE_URL without /v1 suffix and resolves Courses URL cleanly", () => {
		expect(API_BASE_URL.endsWith("/v1")).toBe(false);
		expect(API_BASE_URL.endsWith("/")).toBe(false);
		expect(getCoursesWebUrl("/cohorts/spring-2027")).toMatch(
			/^https?:\/\/.+\/cohorts\/spring-2027$/,
		);
	});

	it("builds an explicit WhatsApp handoff URL with encoded context", () => {
		const url = buildFallbackWhatsAppUrl({
			contactPhone: "+234185238828",
			fullName: "Chidinma Okafor",
			categoryName: "Corporate Events",
			eventDateText: "November 2026",
		});
		expect(url.startsWith("https://wa.me/234185238828?text=")).toBe(true);
		const text = decodeURIComponent(url.split("?text=")[1] ?? "");
		expect(text).toContain("Chidinma Okafor");
		expect(text).toContain("Corporate Events");
		expect(text).toContain("November 2026");
	});
});
