import { z } from "zod";

export const serverEnvSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	PORT: z.coerce.number().int().min(1).max(65535).default(3000),
	LOG_LEVEL: z
		.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
		.default("info"),
	DATABASE_DRIVER: z.enum(["local", "neon"]).default("local"),
	DATABASE_URL: z
		.string()
		.min(1)
		.default(
			"postgresql://nachee:nachee_dev_password@127.0.0.1:5433/nachee_events",
		),
	REDIS_URL: z.string().default("redis://127.0.0.1:6379"),
	BETTER_AUTH_SECRET: z
		.string()
		.min(16)
		.default("dev-only-better-auth-secret-change-in-production"),
	BETTER_AUTH_URL: z.string().url().default("http://127.0.0.1:3000"),
	ALLOWED_ORIGINS: z
		.string()
		.default(
			"http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
		),
	PUBLIC_WEB_URL: z.string().url().default("http://localhost:5173"),
	COURSES_WEB_URL: z.string().url().default("http://localhost:5174"),
	COOKIE_DOMAIN: z.string().optional().default(""),
	TURNSTILE_SECRET_KEY: z.string().optional().default(""),
	CRON_SECRET: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
	input: Record<string, string | undefined> = process.env,
): ServerEnv {
	return serverEnvSchema.parse(input);
}

export function parseAllowedOrigins(raw: string): string[] {
	return raw
		.split(",")
		.map((origin) => origin.trim())
		.filter((origin) => origin.length > 0);
}
