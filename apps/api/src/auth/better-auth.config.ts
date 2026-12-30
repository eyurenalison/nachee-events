import { parseAllowedOrigins, type ServerEnv } from "@nachee/config";
import {
	accounts,
	createQueryDb,
	sessions,
	twoFactors,
	users,
	verifications,
} from "@nachee/database";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";

let cachedAuthInstance: ReturnType<typeof buildBetterAuthInstance> | null =
	null;

function hasLiveResendKey(): boolean {
	const key = process.env.RESEND_API_KEY ?? "";
	return (
		key.startsWith("re_") &&
		!key.includes("replace") &&
		!key.includes("placeholder")
	);
}

async function sendBrandedAuthEmail(params: {
	to: string;
	subject: string;
	heading: string;
	body: string;
	ctaLabel: string;
	ctaUrl: string;
}): Promise<void> {
	const from =
		process.env.RESEND_FROM_EMAIL ??
		process.env.EMAIL_FROM ??
		"Nachee Events <onboarding@resend.dev>";

	const html = `
		<div style="font-family: 'Nunito Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; color: #160b24;">
			<p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #6d28d9; font-weight: 700; margin: 0 0 8px;">Nachee Events</p>
			<h1 style="font-size: 24px; margin: 0 0 12px; color: #160b24;">${params.heading}</h1>
			<p style="font-size: 15px; line-height: 1.6; color: #4b4453; margin: 0 0 24px;">${params.body}</p>
			<a href="${params.ctaUrl}" style="display: inline-block; background: #4c1d95; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;">${params.ctaLabel}</a>
			<p style="font-size: 12px; color: #7c7484; margin-top: 28px; border-top: 1px solid #ece8f0; padding-top: 16px;">If you did not request this email, you can safely ignore it.</p>
		</div>
	`;

	if (!hasLiveResendKey()) {
		if (process.env.NODE_ENV !== "production") {
			console.info(
				`[Nachee Auth Email Sandbox] To: ${params.to} | Subject: ${params.subject} | Link: ${params.ctaUrl}`,
			);
		}
		return;
	}

	const res = await fetch("https://api.resend.com/emails", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			from,
			to: [params.to],
			subject: params.subject,
			html,
		}),
	});

	if (!res.ok) {
		const errText = await res.text().catch(() => "");
		console.error(
			`[Nachee Auth Email] Resend API error (${res.status}): ${errText}`,
		);
	}
}

function buildBetterAuthInstance(env: ServerEnv) {
	const db = createQueryDb({
		url: env.DATABASE_URL,
		driver: env.DATABASE_DRIVER,
	});

	// Enforce email verification automatically in production once a real Resend key is set.
	// In local dev without Resend, verification emails still log to console without blocking testing.
	const enforceEmailVerification =
		env.NODE_ENV === "production" && hasLiveResendKey();

	return betterAuth({
		appName: "Nachee Events",
		baseURL: env.BETTER_AUTH_URL,
		basePath: "/v1/auth",
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS),
		database: drizzleAdapter(db, {
			provider: "pg",
			schema: {
				user: users,
				session: sessions,
				account: accounts,
				verification: verifications,
				twoFactor: twoFactors,
			},
		}),
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: enforceEmailVerification,
			async sendResetPassword({ user, url }) {
				await sendBrandedAuthEmail({
					to: user.email,
					subject: "Reset your Nachee Events password",
					heading: "Reset your password",
					body: `Hi ${user.name || "there"}, click the button below to choose a new password for your Nachee Events account.`,
					ctaLabel: "Reset Password",
					ctaUrl: url,
				});
			},
		},
		emailVerification: {
			sendOnSignUp: true,
			autoSignInAfterVerification: true,
			async sendVerificationEmail({ user, url }) {
				await sendBrandedAuthEmail({
					to: user.email,
					subject: "Verify your Nachee Events email address",
					heading: "Confirm your email address",
					body: `Welcome to Nachee Events, ${user.name || "there"}! Please verify your email address to activate your learner account and enroll in cohorts.`,
					ctaLabel: "Verify Email Address",
					ctaUrl: url,
				});
			},
		},
		session: {
			expiresIn: 60 * 60 * 24 * 7,
			updateAge: 60 * 60 * 24,
			cookieCache: {
				enabled: true,
				maxAge: 5 * 60,
			},
		},
		advanced: {
			useSecureCookies: env.NODE_ENV === "production",
			// On *.onrender.com (Public Suffix List) without a shared custom COOKIE_DOMAIN,
			// cross-origin SPA -> API cookies require SameSite=None + Secure.
			// Once COOKIE_DOMAIN=.yourdomain.com is set, SameSite=Lax is used.
			defaultCookieAttributes:
				env.NODE_ENV === "production" && !env.COOKIE_DOMAIN
					? {
							sameSite: "none",
							secure: true,
							httpOnly: true,
						}
					: undefined,
			crossSubDomainCookies: env.COOKIE_DOMAIN
				? {
						enabled: true,
						domain: env.COOKIE_DOMAIN,
					}
				: undefined,
		},
		plugins: [
			twoFactor({
				issuer: "Nachee Events",
			}),
		],
	});
}

export function createBetterAuthInstance(env: ServerEnv) {
	if (!cachedAuthInstance) {
		cachedAuthInstance = buildBetterAuthInstance(env);
	}
	return cachedAuthInstance;
}

export type BetterAuthInstance = ReturnType<typeof buildBetterAuthInstance>;
