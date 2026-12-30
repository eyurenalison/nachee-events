import crypto from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	and,
	createQueryDb,
	eq,
	eventRegistrations,
	lt,
	outboxEvents,
	specialEvents,
	sql,
} from "@nachee/database";
import {
	Controller,
	Headers,
	HttpCode,
	HttpStatus,
	Post,
	UnauthorizedException,
} from "@nestjs/common";
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";

function verifyCronSecret(
	provided: string | undefined,
	expected: string,
): boolean {
	if (!provided || !expected || expected.length < 16) {
		return false;
	}
	const a = Buffer.from(provided);
	const b = Buffer.from(expected);
	if (a.length !== b.length) {
		return false;
	}
	return crypto.timingSafeEqual(a, b);
}

/**
 * External Cron Reconciliation Endpoint (cron-job.org compatible, Neon-safe).
 *
 * Designed to be triggered every 3–6 hours by cron-job.org (free) so:
 * 1. Neon Free still auto-suspends between runs (~15 CU-hours/month total).
 * 2. No paid Render Cron Job or continuous background polling is needed.
 * 3. Expired unpaid event seat reservations and failed outbox jobs recover reliably.
 */
@SkipThrottle()
@ApiTags("System & Cron")
@Controller("system/cron")
export class CronController {
	@Post("reconcile")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "runScheduledReconciliation",
		summary:
			"Trigger scheduled reconciliation (release expired unpaid seats & retry stranded outbox events)",
		description:
			"Protected by X-Cron-Secret. Intended to be invoked every 3–6 hours via cron-job.org so Neon Free can scale to zero between runs.",
	})
	@ApiHeader({
		name: "x-cron-secret",
		required: true,
		description: "Shared secret matching CRON_SECRET environment variable",
	})
	@ApiResponse({ status: 200, description: "Reconciliation completed" })
	@ApiResponse({ status: 401, description: "Invalid or missing X-Cron-Secret" })
	async reconcile(@Headers("x-cron-secret") cronSecret: string | undefined) {
		const env = parseServerEnv();
		if (!verifyCronSecret(cronSecret, env.CRON_SECRET)) {
			throw new UnauthorizedException("Invalid or missing cron secret");
		}

		const db = createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});

		const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

		// 1. Release expired unpaid event reservations older than 30 minutes
		const expiredRows = await db
			.update(eventRegistrations)
			.set({ status: "expired" })
			.where(
				and(
					eq(eventRegistrations.status, "pending"),
					lt(eventRegistrations.createdAt, thirtyMinutesAgo),
				),
			)
			.returning();

		if (expiredRows.length > 0) {
			const countsByEvent = new Map<string, number>();
			for (const row of expiredRows) {
				countsByEvent.set(
					row.eventId,
					(countsByEvent.get(row.eventId) ?? 0) + 1,
				);
			}
			for (const [eventId, count] of countsByEvent.entries()) {
				await db
					.update(specialEvents)
					.set({
						seatsReserved: sql`GREATEST(0, ${specialEvents.seatsReserved} - ${count})`,
					})
					.where(eq(specialEvents.id, eventId));
			}
		}

		// 2. Requeue failed outbox events with fewer than 5 attempts
		const requeuedOutbox = await db
			.update(outboxEvents)
			.set({
				status: "pending",
				lastError: null,
			})
			.where(
				and(eq(outboxEvents.status, "failed"), lt(outboxEvents.attempts, 5)),
			)
			.returning();

		return {
			ok: true,
			expiredReservationsReleased: expiredRows.length,
			outboxEventsRequeued: requeuedOutbox.length,
			checkedAt: new Date().toISOString(),
		};
	}
}
