import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	usePublicFaqs,
	usePublicLegalDoc,
	usePublicServices,
	usePublicWorks,
} from "@/lib/public-content";

function createWrapper() {
	const qc = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
		},
	});
	return ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={qc}>{children}</QueryClientProvider>
	);
}

describe("Public Content Live API Hydration Hooks", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("fetches /v1/public/services, /works, /faqs, and /legal/:slug cleanly", async () => {
		const fetchMock = vi.fn(async (input: string | URL | Request) => {
			const url = String(input);
			if (url.endsWith("/v1/public/services")) {
				return {
					ok: true,
					json: async () => ({
						categories: [
							{
								id: "cat-1",
								slug: "weddings-traditional-white",
								name: "Weddings (Traditional & White)",
								summary: "Full wedding direction",
							},
						],
					}),
				};
			}
			if (url.endsWith("/v1/public/works")) {
				return {
					ok: true,
					json: async () => ({
						works: [
							{
								id: "w-1",
								slug: "lagos-garden-wedding",
								title: "Lagos Garden Wedding",
							},
						],
					}),
				};
			}
			if (url.endsWith("/v1/public/faqs")) {
				return {
					ok: true,
					json: async () => ({
						faqs: [
							{
								id: "faq-1",
								category: "Bookings",
								question: "Do you travel?",
								answer: "Yes, nationwide and destination events.",
							},
						],
					}),
				};
			}
			if (url.endsWith("/v1/public/legal/privacy-policy")) {
				return {
					ok: true,
					json: async () => ({
						document: {
							slug: "privacy-policy",
							title: "Privacy Policy",
							version: "1.0",
							bodyMarkdown: "# Privacy",
							isPublished: true,
						},
					}),
				};
			}
			return { ok: false, status: 404, text: async () => "Not Found" };
		});
		vi.stubGlobal("fetch", fetchMock);

		const services = renderHook(() => usePublicServices(), {
			wrapper: createWrapper(),
		});
		const works = renderHook(() => usePublicWorks(), {
			wrapper: createWrapper(),
		});
		const faqs = renderHook(() => usePublicFaqs(), {
			wrapper: createWrapper(),
		});
		const legal = renderHook(() => usePublicLegalDoc("privacy-policy"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(services.result.current.isSuccess).toBe(true);
			expect(works.result.current.isSuccess).toBe(true);
			expect(faqs.result.current.isSuccess).toBe(true);
			expect(legal.result.current.isSuccess).toBe(true);
		});

		expect(services.result.current.data?.categories?.[0]?.slug).toBe(
			"weddings-traditional-white",
		);
		expect(works.result.current.data?.works?.[0]?.slug).toBe(
			"lagos-garden-wedding",
		);
		expect(faqs.result.current.data?.faqs?.[0]?.category).toBe("Bookings");
		expect(legal.result.current.data?.document?.title).toBe("Privacy Policy");
	});
});
