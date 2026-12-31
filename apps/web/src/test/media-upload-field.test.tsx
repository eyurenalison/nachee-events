import { MediaUploadField } from "@nachee/ui";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("Shared MediaUploadField Component", () => {
	beforeEach(() => {
		vi.stubGlobal("URL", {
			...URL,
			createObjectURL: vi.fn(() => "blob:http://localhost:5173/preview-img"),
			revokeObjectURL: vi.fn(),
		});
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	it("renders empty dropzone, handles image selection, and displays file size & type pill", () => {
		const onFileSelected = vi.fn();

		const { container } = render(
			<MediaUploadField
				label="Cover Image"
				hint="JPG or PNG up to 10 MB"
				onFileSelected={onFileSelected}
			/>,
		);

		expect(screen.getByText("Cover Image")).toBeTruthy();
		expect(screen.getByText(/Click to upload from your device/i)).toBeTruthy();

		const input = container.querySelector(
			'input[type="file"]',
		) as HTMLInputElement;
		expect(input).toBeTruthy();

		const imageFile = new File(["x".repeat(4096)], "luxury-wedding.jpg", {
			type: "image/jpeg",
		});
		fireEvent.change(input, { target: { files: [imageFile] } });

		expect(onFileSelected).toHaveBeenCalledTimes(1);
		expect(onFileSelected).toHaveBeenCalledWith(
			expect.objectContaining({
				name: "luxury-wedding.jpg",
				mimeType: "image/jpeg",
				mediaType: "photo",
				sizeBytes: 4096,
				previewUrl: "blob:http://localhost:5173/preview-img",
			}),
		);
	});

	it("renders preview with Replace and Remove actions when currentPreviewUrl is provided", () => {
		const onFileSelected = vi.fn();
		const onClear = vi.fn();

		render(
			<MediaUploadField
				label="Cohort Cover"
				currentPreviewUrl="/images/hero-luxury-bright.jpg"
				currentPreviewAlt="Spring Cohort Cover"
				onFileSelected={onFileSelected}
				onClear={onClear}
			/>,
		);

		const img = screen.getByAltText("Spring Cohort Cover") as HTMLImageElement;
		expect(img.getAttribute("src")).toBe("/images/hero-luxury-bright.jpg");

		const removeBtn = screen.getByRole("button", { name: /Remove/i });
		fireEvent.click(removeBtn);
		expect(onClear).toHaveBeenCalledTimes(1);
	});
});
