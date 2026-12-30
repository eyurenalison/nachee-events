import { API_BASE_URL } from "./api";

export const ADMIN_STAFF_ROLES = new Set([
	"super_admin",
	"admin",
	"content_editor",
	"finance_manager",
	"support_agent",
]);

export interface AdminPrincipal {
	userId: string;
	email: string;
	name: string;
	emailVerified: boolean;
	twoFactorEnabled: boolean;
	mfaVerified: boolean;
	roles: string[];
	permissions: string[];
}

export const ADMIN_SESSION_QUERY_KEY = ["admin", "session"] as const;

function getApiOrigin(): string {
	return API_BASE_URL.replace(/\/v1\/?$/, "").replace(/\/+$/, "");
}

export function hasAdminRole(principal: AdminPrincipal | null | undefined) {
	if (!principal) return false;
	return principal.roles.some((r) => ADMIN_STAFF_ROLES.has(r));
}

export async function fetchAdminSession(): Promise<AdminPrincipal | null> {
	try {
		const res = await fetch(`${getApiOrigin()}/v1/me`, {
			method: "GET",
			credentials: "include",
			headers: { Accept: "application/json" },
		});
		if (!res.ok) return null;
		const data = (await res.json()) as AdminPrincipal | null;
		if (!data || !hasAdminRole(data)) return null;
		return data;
	} catch {
		return null;
	}
}

export async function signInAdmin(input: {
	email: string;
	password: string;
}): Promise<AdminPrincipal> {
	const origin = getApiOrigin();
	const res = await fetch(`${origin}/v1/auth/sign-in/email`, {
		method: "POST",
		credentials: "include",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json",
		},
		body: JSON.stringify({
			email: input.email.trim().toLowerCase(),
			password: input.password,
		}),
	});

	if (!res.ok) {
		const errBody = (await res.json().catch(() => null)) as {
			message?: string;
			detail?: string;
		} | null;
		throw new Error(
			errBody?.message ||
				errBody?.detail ||
				"Invalid email or password. Please check your staff credentials.",
		);
	}

	const principal = await fetchAdminSession();
	if (!principal) {
		await signOutAdmin().catch(() => undefined);
		throw new Error(
			"This account does not have staff administrator permissions.",
		);
	}

	return principal;
}

export async function signOutAdmin(): Promise<void> {
	await fetch(`${getApiOrigin()}/v1/auth/sign-out`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({}),
	}).catch(() => undefined);
}
