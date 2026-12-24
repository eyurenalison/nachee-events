import { parseAllowedOrigins, type ServerEnv } from "@nachee/config";
import { createQueryDb } from "@nachee/database";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";

export function createBetterAuthInstance(env: ServerEnv) {
	const db = createQueryDb({
		url: env.DATABASE_URL,
		driver: env.DATABASE_DRIVER,
	});

	return betterAuth({
		appName: "Nachee Events",
		baseURL: env.BETTER_AUTH_URL,
		basePath: "/v1/auth",
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS),
		database: drizzleAdapter(db, {
			provider: "pg",
		}),
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: env.NODE_ENV === "production",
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

export type BetterAuthInstance = ReturnType<typeof createBetterAuthInstance>;
