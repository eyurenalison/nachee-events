function resolveCoursesApiOrigin(rawUrl: string): string {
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

export const COURSES_API_ORIGIN = resolveCoursesApiOrigin(
	import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000",
);

export function getPublicWebUrl(): string {
	const raw = (
		import.meta.env.VITE_PUBLIC_WEB_URL ?? "http://localhost:5173"
	).trim();
	const withProtocol = /^https?:\/\//i.test(raw)
		? raw
		: raw.startsWith("localhost") || raw.startsWith("127.0.0.1")
			? `http://${raw}`
			: `https://${raw}`;
	return withProtocol.replace(/\/+$/, "");
}

export interface LearnerPrincipal {
	userId: string;
	email: string;
	name: string;
	emailVerified: boolean;
	roles: string[];
}

export interface PasswordRuleResult {
	id: string;
	label: string;
	met: boolean;
}

export interface PasswordStrengthResult {
	score: 0 | 1 | 2 | 3 | 4;
	label: "Too short" | "Weak" | "Fair" | "Good" | "Strong";
	barColor: string;
	textColor: string;
	isAcceptable: boolean;
	rules: PasswordRuleResult[];
}

export function evaluatePasswordStrength(
	password: string,
): PasswordStrengthResult {
	const rules: PasswordRuleResult[] = [
		{
			id: "length",
			label: "At least 8 characters",
			met: password.length >= 8,
		},
		{
			id: "upper",
			label: "One uppercase letter (A–Z)",
			met: /[A-Z]/.test(password),
		},
		{
			id: "lower",
			label: "One lowercase letter (a–z)",
			met: /[a-z]/.test(password),
		},
		{
			id: "number",
			label: "One number (0–9)",
			met: /\d/.test(password),
		},
		{
			id: "special",
			label: "One special character (!@#$...)",
			met: /[^A-Za-z0-9]/.test(password),
		},
	];

	if (!password) {
		return {
			score: 0,
			label: "Too short",
			barColor: "bg-border-subtle",
			textColor: "text-ink-muted",
			isAcceptable: false,
			rules,
		};
	}

	const metCount = rules.filter((r) => r.met).length;
	const hasMinLength = rules[0]?.met ?? false;

	if (!hasMinLength || metCount <= 2) {
		return {
			score: 1,
			label: "Weak",
			barColor: "bg-red-500",
			textColor: "text-red-600",
			isAcceptable: false,
			rules,
		};
	}
	if (metCount === 3) {
		return {
			score: 2,
			label: "Fair",
			barColor: "bg-amber-500",
			textColor: "text-amber-600",
			isAcceptable: false,
			rules,
		};
	}
	if (metCount === 4) {
		return {
			score: 3,
			label: "Good",
			barColor: "bg-purple-brand",
			textColor: "text-purple-brand",
			isAcceptable: true,
			rules,
		};
	}
	return {
		score: 4,
		label: "Strong",
		barColor: "bg-emerald-600",
		textColor: "text-emerald-700",
		isAcceptable: true,
		rules,
	};
}

export async function fetchLearnerSession(): Promise<LearnerPrincipal | null> {
	try {
		const res = await fetch(`${COURSES_API_ORIGIN}/v1/me`, {
			method: "GET",
			credentials: "include",
			headers: { Accept: "application/json" },
		});
		if (!res.ok) return null;
		const data = (await res.json()) as LearnerPrincipal | null;
		return data?.userId ? data : null;
	} catch {
		return null;
	}
}

export interface SignUpLearnerResult {
	principal: LearnerPrincipal | null;
	requiresVerification: boolean;
	email: string;
}

/**
 * Safely extracts an internal `?redirect=` path from a URL query string,
 * handling both plain strings (`?redirect=/cohorts/foo`) and TanStack Router's
 * JSON-encoded search strings (`?redirect=%22%2Fcohorts%2Ffoo%22`).
 */
export function parseSafeRedirect(searchStr: string): string | null {
	const raw = new URLSearchParams(searchStr).get("redirect");
	if (!raw) return null;
	let candidate = raw.trim();
	if (candidate.startsWith('"') && candidate.endsWith('"')) {
		try {
			const parsed = JSON.parse(candidate);
			if (typeof parsed === "string") candidate = parsed.trim();
		} catch {
			candidate = candidate.slice(1, -1).trim();
		}
	}
	return candidate.startsWith("/") && !candidate.startsWith("//")
		? candidate
		: null;
}

function safeCallbackUrl(callbackPath?: string): string {
	const clean =
		callbackPath?.startsWith("/") && !callbackPath.startsWith("//")
			? callbackPath
			: "/dashboard";
	return `${window.location.origin}${clean}`;
}

export async function signUpLearner(input: {
	name: string;
	email: string;
	password: string;
	callbackPath?: string;
}): Promise<SignUpLearnerResult> {
	const cleanEmail = input.email.trim().toLowerCase();
	const res = await fetch(`${COURSES_API_ORIGIN}/v1/auth/sign-up/email`, {
		method: "POST",
		credentials: "include",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json",
		},
		body: JSON.stringify({
			name: input.name.trim(),
			email: cleanEmail,
			password: input.password,
			callbackURL: safeCallbackUrl(input.callbackPath),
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
				"Unable to create account. That email may already be registered.",
		);
	}

	const principal = await fetchLearnerSession();
	if (principal) {
		return {
			principal,
			requiresVerification: false,
			email: principal.email,
		};
	}

	return {
		principal: null,
		requiresVerification: true,
		email: cleanEmail,
	};
}

export async function resendVerificationEmail(
	email: string,
	callbackPath?: string,
): Promise<void> {
	await fetch(`${COURSES_API_ORIGIN}/v1/auth/send-verification-email`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			email: email.trim().toLowerCase(),
			callbackURL: safeCallbackUrl(callbackPath),
		}),
	});
}

export async function requestLearnerPasswordReset(
	email: string,
): Promise<void> {
	await fetch(`${COURSES_API_ORIGIN}/v1/auth/request-password-reset`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			email: email.trim().toLowerCase(),
			redirectTo: `${window.location.origin}/login`,
		}),
	});
}

export async function signInLearner(input: {
	email: string;
	password: string;
}): Promise<LearnerPrincipal> {
	const res = await fetch(`${COURSES_API_ORIGIN}/v1/auth/sign-in/email`, {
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
				"Invalid email or password. Please check your credentials and try again.",
		);
	}

	const principal = await fetchLearnerSession();
	if (!principal) {
		throw new Error("Signed in, but could not verify active session cookie.");
	}
	return principal;
}

export async function signOutLearner(): Promise<void> {
	await fetch(`${COURSES_API_ORIGIN}/v1/auth/sign-out`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({}),
	}).catch(() => undefined);
}
