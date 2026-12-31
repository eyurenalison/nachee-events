import { NacheeVideoPlayer } from "@nachee/video-player";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

describe("NacheeVideoPlayer (720p MVP, Poster, Captions & Anti-Download)", () => {
	afterEach(() => {
		cleanup();
	});

	it("renders auto-extracted poster, WebVTT captions track, nodownload attribute, and blocks right-click", () => {
		const { container } = render(
			<NacheeVideoPlayer
				title="Tier Engineering & Ganache Precision"
				streamUrl="https://cdn.example.com/private/lesson-1/720p.m3u8"
				posterUrl="data:image/jpeg;base64,AUTO_EXTRACTED_POSTER"
				captionsUrl="blob:http://localhost:5174/lesson-1.vtt"
				watermarkText="learner@nachee-events.com"
				renditions={[{ code: "720p_mvp", height: 720, label: "720p HD" }]}
			/>,
		);

		const video = container.querySelector("video") as HTMLVideoElement;
		expect(video).toBeTruthy();
		expect(video.getAttribute("poster")).toBe(
			"data:image/jpeg;base64,AUTO_EXTRACTED_POSTER",
		);
		expect(video.getAttribute("controlslist")).toContain("nodownload");

		const track = container.querySelector(
			'track[kind="captions"]',
		) as HTMLTrackElement;
		expect(track).toBeTruthy();
		expect(track.getAttribute("src")).toBe(
			"blob:http://localhost:5174/lesson-1.vtt",
		);

		// Right-click context menu must be prevented on course videos
		const prevented = !fireEvent.contextMenu(video);
		expect(prevented).toBe(true);

		// Quality selector stays hidden when <= 1 rendition is advertised (720p MVP rule)
		expect(screen.queryByLabelText(/Video quality/i)).toBeNull();
	});

	it("reveals quality selector automatically when multiple future renditions are enabled", () => {
		render(
			<NacheeVideoPlayer
				title="Multi-Rendition Future Lesson"
				streamUrl="https://cdn.example.com/private/lesson-2/master.m3u8"
				watermarkText="learner@nachee-events.com"
				renditions={[
					{ code: "720p", height: 720, label: "720p HD" },
					{ code: "1080p", height: 1080, label: "1080p Full HD" },
				]}
			/>,
		);

		// In jsdom (no MediaSource/HLS), dismiss the HLS fallback banner to reveal controls
		const dismissBtn = screen.queryByRole("button", { name: /Dismiss/i });
		if (dismissBtn) {
			fireEvent.click(dismissBtn);
		}

		expect(screen.getByLabelText(/Video quality/i)).toBeTruthy();
	});
});
