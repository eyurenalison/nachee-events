import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";

@SkipThrottle()
@ApiTags("Health")
@Controller("health")
export class HealthController {
	/**
	 * Liveness probe: strictly zero DB or Redis queries so it never wakes Neon
	 * or burns Upstash command budgets (§15.3, API-16).
	 */
	@Get("live")
	@ApiOperation({
		operationId: "healthLive",
		summary: "Process liveness check (zero database wakeup)",
		description:
			"Returns HTTP 200 if the NestJS process is alive. Intentionally performs zero database or Redis calls so Neon can scale to zero.",
	})
	@ApiResponse({
		status: 200,
		description: "API process is alive",
		schema: {
			type: "object",
			properties: {
				status: { type: "string", example: "ok" },
				timestamp: { type: "string", format: "date-time" },
				dbChecked: { type: "boolean", example: false },
			},
		},
	})
	live() {
		return {
			status: "ok",
			timestamp: new Date().toISOString(),
			dbChecked: false,
		};
	}

	@Get("ready")
	@ApiOperation({
		operationId: "healthReady",
		summary: "Controlled readiness check",
		description:
			"Reports runtime readiness and configuration validity. Use sparingly from external monitors to protect free-tier quotas.",
	})
	@ApiResponse({
		status: 200,
		description: "API configuration is ready",
		schema: {
			type: "object",
			properties: {
				status: { type: "string", example: "ready" },
				environment: { type: "string", example: "development" },
				databaseDriver: { type: "string", example: "local" },
				timestamp: { type: "string", format: "date-time" },
			},
		},
	})
	ready() {
		return {
			status: "ready",
			environment: process.env.NODE_ENV ?? "development",
			databaseDriver: process.env.DATABASE_DRIVER ?? "local",
			timestamp: new Date().toISOString(),
		};
	}
}
