import { type Tracer, trace } from "@opentelemetry/api";
import * as Sentry from "@sentry/node";
import pino, { type Logger } from "pino";

/**
 * Mandatory redaction paths for all structured backend logs (NFR-07 / ARC-15 / P08-T02).
 * Never log passwords, session tokens, cookies, presigned URLs, card data, or webhook secrets.
 */
export const SENSITIVE_REDACT_PATHS: string[] = [
	"req.headers.authorization",
	"req.headers.cookie",
	"req.headers['x-paystack-signature']",
	"req.headers['verif-hash']",
	"req.headers['x-transcoder-secret']",
	"password",
	"*.password",
	"token",
	"*.token",
	"secret",
	"*.secret",
	"presignedUrl",
	"*.presignedUrl",
	"signedUrl",
	"*.signedUrl",
	"cardNumber",
	"*.cardNumber",
	"cvv",
	"*.cvv",
	"email",
	"*.email",
	"phone",
	"*.phone",
];

/**
 * Application-side provider quota & budget alert thresholds (ARC-17 / ARC-18 / NFR-09).
 */
export const PROVIDER_BUDGET_THRESHOLDS = {
	r2StorageMaxBytes: 10 * 1024 * 1024 * 1024, // 10 GiB-month free tier cap
	r2WarnRatio: 0.7,
	r2CriticalRatio: 0.85,
	neonFreeCuHoursMonthly: 100,
	upstashFreeCommandsMonthly: 500_000,
} as const;

export function createRedactedLogger(
	serviceName: string,
	level = "info",
): Logger {
	return pino({
		name: serviceName,
		level,
		redact: {
			paths: SENSITIVE_REDACT_PATHS,
			censor: "[REDACTED]",
		},
		timestamp: pino.stdTimeFunctions.isoTime,
	});
}

export interface SentryServerOptions {
	dsn?: string;
	environment: string;
	release?: string;
	tracesSampleRate?: number;
}

/**
 * Initialize Sentry on Node.js services with PII strictly disabled (P08-T02).
 */
export function initSentryServer(options: SentryServerOptions): boolean {
	if (!options.dsn) {
		return false;
	}
	Sentry.init({
		dsn: options.dsn,
		environment: options.environment,
		release: options.release,
		tracesSampleRate: options.tracesSampleRate ?? 0.1,
		beforeSend(event) {
			if (event.user) {
				delete event.user.email;
				delete event.user.ip_address;
			}
			if (event.request?.headers) {
				delete event.request.headers.authorization;
				delete event.request.headers.cookie;
			}
			return event;
		},
	});
	return true;
}

export function getServiceTracer(serviceName: string): Tracer {
	return trace.getTracer(serviceName);
}

/**
 * Evaluate quota usage ratio and return severity without continuous polling.
 */
export function evaluateQuotaStatus(
	used: number,
	limit: number,
): "ok" | "warn" | "critical" | "exceeded" {
	if (limit <= 0) return "ok";
	const ratio = used / limit;
	if (ratio >= 1) return "exceeded";
	if (ratio >= PROVIDER_BUDGET_THRESHOLDS.r2CriticalRatio) return "critical";
	if (ratio >= PROVIDER_BUDGET_THRESHOLDS.r2WarnRatio) return "warn";
	return "ok";
}
