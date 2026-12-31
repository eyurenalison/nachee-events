import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

export interface PublicFaqItem {
	id: string;
	category: string;
	question: string;
	answer: string;
}

export interface PublicLegalDoc {
	slug: string;
	title: string;
	version: string;
	bodyMarkdown: string;
	isPublished: boolean;
}

export interface PublicServiceCategory {
	id: string;
	slug: string;
	name: string;
	groupName?: string;
	summary: string;
	coverImageUrl?: string | null;
	displayOrder?: number;
}

export interface PublicWorkItem {
	id: string;
	slug: string;
	title: string;
	summary?: string | null;
	coverImageUrl?: string | null;
	coverImageAlt?: string | null;
	isFeatured?: boolean;
}

export function usePublicServices() {
	return useQuery({
		queryKey: ["public", "services"],
		queryFn: () =>
			apiFetch<{ categories?: PublicServiceCategory[] }>("/v1/public/services"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});
}

export function usePublicWorks() {
	return useQuery({
		queryKey: ["public", "works"],
		queryFn: () => apiFetch<{ works?: PublicWorkItem[] }>("/v1/public/works"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});
}

export function usePublicFaqs() {
	return useQuery({
		queryKey: ["public", "faqs"],
		queryFn: () => apiFetch<{ faqs?: PublicFaqItem[] }>("/v1/public/faqs"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});
}

export function usePublicLegalDoc(slug: string) {
	return useQuery({
		queryKey: ["public", "legal", slug],
		queryFn: () =>
			apiFetch<{ document?: PublicLegalDoc | null }>(
				`/v1/public/legal/${encodeURIComponent(slug)}`,
			),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
		enabled: Boolean(slug),
	});
}
