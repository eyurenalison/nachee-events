import { useEffect } from "react";

function resolveApiOrigin(rawUrl: string): string {
	const trimmed = rawUrl
		.trim()
		.replace(/\/v1\/?$/, "")
		.replace(/\/+$/, "");
	// Allow relative same-origin proxy (e.g. VITE_API_BASE_URL=/v1 with Render rewrite /v1/* -> API)
	if (!trimmed) return "";
	const withProtocol = /^https?:\/\//i.test(trimmed)
		? trimmed
		: trimmed.startsWith("localhost") || trimmed.startsWith("127.0.0.1")
			? `http://${trimmed}`
			: `https://${trimmed}`;

	// Keep local dev same-site (localhost <-> 127.0.0.1) so SameSite=Lax session cookies always work
	if (typeof window !== "undefined") {
		try {
			const parsed = new URL(withProtocol);
			const host = window.location.hostname;
			if (
				(host === "localhost" && parsed.hostname === "127.0.0.1") ||
				(host === "127.0.0.1" && parsed.hostname === "localhost")
			) {
				parsed.hostname = host;
				return parsed.toString().replace(/\/+$/, "");
			}
		} catch {
			// Fall back to normalized URL
		}
	}
	return withProtocol;
}

export const API_BASE_URL = resolveApiOrigin(
	import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000",
);

/**
 * Resolves the live Courses platform URL safely, automatically prepending `https://`
 * if a hostname was configured without a protocol (e.g. `nachee-courses.onrender.com`).
 */
export function getCoursesWebUrl(path = ""): string {
	const raw = (
		import.meta.env.VITE_COURSES_WEB_URL ?? "http://localhost:5174"
	).trim();
	const withProtocol = /^https?:\/\//i.test(raw)
		? raw
		: raw.startsWith("localhost") || raw.startsWith("127.0.0.1")
			? `http://${raw}`
			: `https://${raw}`;
	const base = withProtocol.replace(/\/+$/, "");
	if (!path) return base;
	return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiFetch<T>(
	path: string,
	init?: RequestInit,
): Promise<T> {
	const response = await fetch(`${API_BASE_URL}${path}`, {
		credentials: "include",
		headers: {
			"Content-Type": "application/json",
			...(init?.headers ?? {}),
		},
		...init,
	});
	if (!response.ok) {
		const text = await response.text().catch(() => "");
		throw new Error(text || `API error ${response.status}`);
	}
	return (await response.json()) as T;
}

export interface GuestEnquiryResponse {
	enquiry: {
		id: string;
		fullName: string;
		categorySlug: string;
		status: string;
	};
	handoff: {
		contactPhone: string;
		whatsappVerified: boolean;
		whatsappUrl: string;
		automaticSend: false;
	};
}

export function buildFallbackWhatsAppUrl(params: {
	contactPhone: string;
	fullName: string;
	categoryName: string;
	eventDateText?: string;
}): string {
	const digits = params.contactPhone.replace(/[^\d]/g, "");
	const parts = [
		`Hello Nachee Events, my name is ${params.fullName}.`,
		`I would like a consultation for ${params.categoryName}.`,
	];
	if (params.eventDateText) {
		parts.push(`Preferred date: ${params.eventDateText}.`);
	}
	return `https://wa.me/${digits}?text=${encodeURIComponent(parts.join(" "))}`;
}

/**
 * Sets document title, meta description, and canonical URL cleanly per route (P04-T08).
 */
export function usePageSeo(options: {
	title: string;
	description: string;
	canonicalPath?: string;
}) {
	useEffect(() => {
		document.title = options.title;
		let desc = document.querySelector<HTMLMetaElement>(
			'meta[name="description"]',
		);
		if (!desc) {
			desc = document.createElement("meta");
			desc.name = "description";
			document.head.appendChild(desc);
		}
		desc.content = options.description;

		if (options.canonicalPath) {
			let link = document.querySelector<HTMLLinkElement>(
				'link[rel="canonical"]',
			);
			if (!link) {
				link = document.createElement("link");
				link.rel = "canonical";
				document.head.appendChild(link);
			}
			link.href = `${window.location.origin}${options.canonicalPath}`;
		}
	}, [options.title, options.description, options.canonicalPath]);
}
