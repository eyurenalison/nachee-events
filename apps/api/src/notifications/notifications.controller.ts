import { parseServerEnv } from "@nachee/config";
import {
	createCampaignSchema,
	isDisallowedShopSegment,
	updateNotificationPreferencesSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	desc,
	emailCampaigns,
	emailDeliveries,
	emailSuppressions,
	eq,
	mediaAssets,
	notificationPreferences,
	notifications,
	outboxEvents,
	publishProjections,
	sql,
} from "@nachee/database";
import {
	BadRequestException,
	Body,
	Controller,
	Get,
	NotFoundException,
	Param,
	Patch,
	Post,
	Query,
	Req,
	UnauthorizedException,
	UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";

const R2_FREE_CAP_BYTES = 10 * 1024 * 1024 * 1024;

function getDatabaseClient() {
	const env = parseServerEnv();
	return createQueryDb({
		url: env.DATABASE_URL,
		driver: env.DATABASE_DRIVER,
	});
}

@ApiTags("Notifications, Campaigns & System Ops")
@Controller()
export class NotificationsController {
	// =========================================================================
	// LEARNER / AUTHENTICATED INBOX & PREFERENCES (API-13)
	// =========================================================================

	@Get("me/notifications")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "listMyNotifications",
		summary:
			"List authenticated user's in-app notifications (manual/focus fetch; no polling)",
	})
	async listMyNotifications(
		@Req() req: AuthenticatedRequest,
		@Query("unreadOnly") unreadOnly?: string,
	) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();
		const db = getDatabaseClient();
		const allItems = await db
			.select()
			.from(notifications)
			.where(eq(notifications.recipientUserId, userId))
			.orderBy(desc(notifications.createdAt))
			.limit(50);

		const items =
			unreadOnly === "true" ? allItems.filter((n) => !n.readAt) : allItems;
		const unreadCount = allItems.filter((n) => !n.readAt).length;
		return { items, unreadCount };
	}

	@Post("me/notifications/:id/read")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "markNotificationRead",
		summary: "Mark a single in-app notification as read",
	})
	async markNotificationRead(
		@Req() req: AuthenticatedRequest,
		@Param("id") id: string,
	) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();
		const db = getDatabaseClient();
		const [existing] = await db
			.select()
			.from(notifications)
			.where(eq(notifications.id, id));
		if (existing?.recipientUserId !== userId) {
			throw new NotFoundException("Notification not found");
		}
		const [updated] = await db
			.update(notifications)
			.set({ readAt: new Date() })
			.where(eq(notifications.id, id))
			.returning();
		return updated;
	}

	@Post("me/notifications/read-all")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "markAllNotificationsRead",
		summary: "Mark all unread in-app notifications as read for current user",
	})
	async markAllNotificationsRead(@Req() req: AuthenticatedRequest) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();
		const db = getDatabaseClient();
		await db
			.update(notifications)
			.set({ readAt: new Date() })
			.where(eq(notifications.recipientUserId, userId));
		return { ok: true };
	}

	@Get("me/notification-preferences")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "getMyNotificationPreferences",
		summary: "Get notification and marketing consent preferences",
	})
	async getPreferences(@Req() req: AuthenticatedRequest) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();
		const db = getDatabaseClient();
		const [existing] = await db
			.select()
			.from(notificationPreferences)
			.where(eq(notificationPreferences.userId, userId));
		if (existing) return existing;
		return {
			userId,
			inAppEnabled: true,
			transactionalEmailEnabled: true,
			cohortAnnouncementsEmail: true,
			eventRemindersEmail: true,
			marketingConsent: false,
		};
	}

	@Patch("me/notification-preferences")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "updateMyNotificationPreferences",
		summary: "Update notification and email marketing consent preferences",
	})
	async updatePreferences(
		@Req() req: AuthenticatedRequest,
		@Body() body: unknown,
	) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();
		const parsed = updateNotificationPreferencesSchema.safeParse(body);
		if (!parsed.success) {
			throw new BadRequestException(parsed.error.flatten());
		}
		const db = getDatabaseClient();
		const now = new Date();
		const [saved] = await db
			.insert(notificationPreferences)
			.values({
				userId,
				inAppEnabled: parsed.data.inAppEnabled ?? true,
				transactionalEmailEnabled:
					parsed.data.transactionalEmailEnabled ?? true,
				cohortAnnouncementsEmail: parsed.data.cohortAnnouncementsEmail ?? true,
				eventRemindersEmail: parsed.data.eventRemindersEmail ?? true,
				marketingConsent: parsed.data.marketingConsent ?? false,
				marketingConsentUpdatedAt:
					parsed.data.marketingConsent !== undefined ? now : undefined,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: notificationPreferences.userId,
				set: {
					...parsed.data,
					...(parsed.data.marketingConsent !== undefined
						? { marketingConsentUpdatedAt: now }
						: {}),
					updatedAt: now,
				},
			})
			.returning();
		return saved;
	}

	// =========================================================================
	// ADMIN CAMPAIGNS, SEGMENTATION & SUPPRESSIONS (UI-ADM-13 / API-15)
	// =========================================================================

	@Get("admin/campaigns")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("notifications:manage")
	@ApiOperation({
		operationId: "adminListCampaigns",
		summary: "List admin email campaigns and recent delivery/suppression stats",
	})
	async adminListCampaigns() {
		const db = getDatabaseClient();
		const [campaigns, suppressions, recentDeliveries] = await Promise.all([
			db
				.select()
				.from(emailCampaigns)
				.orderBy(desc(emailCampaigns.createdAt))
				.limit(50),
			db
				.select()
				.from(emailSuppressions)
				.orderBy(desc(emailSuppressions.createdAt))
				.limit(50),
			db
				.select()
				.from(emailDeliveries)
				.orderBy(desc(emailDeliveries.createdAt))
				.limit(50),
		]);
		return { campaigns, suppressions, recentDeliveries };
	}

	@Post("admin/campaigns")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("notifications:manage")
	@ApiOperation({
		operationId: "adminCreateCampaign",
		summary:
			"Create or schedule a segmented email campaign (events, learners, cohorts, enquiries, booking_clients; no shop)",
	})
	async adminCreateCampaign(
		@Req() req: AuthenticatedRequest,
		@Body() body: Record<string, unknown>,
	) {
		if (
			typeof body?.segmentType === "string" &&
			isDisallowedShopSegment(body.segmentType)
		) {
			throw new BadRequestException(
				"Shop/order segmentation is explicitly excluded from MVP",
			);
		}
		const parsed = createCampaignSchema.safeParse(body);
		if (!parsed.success) {
			throw new BadRequestException(parsed.error.flatten());
		}

		const db = getDatabaseClient();
		const sendNow = Boolean(body?.sendNow) && !parsed.data.scheduledFor;
		const explicitRecipients = Array.isArray(body?.recipientEmails)
			? (body.recipientEmails as unknown[]).filter(
					(e): e is string => typeof e === "string" && e.includes("@"),
				)
			: [];

		const [created] = await db
			.insert(emailCampaigns)
			.values({
				name: parsed.data.name,
				segmentType: parsed.data.segmentType,
				segmentFilterId: parsed.data.segmentFilterId ?? null,
				templateKey: parsed.data.templateKey,
				subject: parsed.data.subject,
				previewText: parsed.data.previewText ?? null,
				bodyMarkdown: parsed.data.bodyMarkdown,
				status: sendNow
					? "sent"
					: parsed.data.scheduledFor
						? "scheduled"
						: "draft",
				scheduledFor: parsed.data.scheduledFor
					? new Date(parsed.data.scheduledFor)
					: null,
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		// Dispatch via Resend when sendNow=true and live RESEND_API_KEY is configured
		let sentViaResend = 0;
		const resendKey = process.env.RESEND_API_KEY ?? "";
		const hasLiveResend =
			resendKey.startsWith("re_") &&
			!resendKey.includes("replace") &&
			!resendKey.includes("placeholder");

		if (sendNow && explicitRecipients.length > 0 && hasLiveResend) {
			const suppressedRows = await db.select().from(emailSuppressions);
			const suppressedSet = new Set(
				suppressedRows.map((s) => s.email.toLowerCase()),
			);
			const from =
				process.env.RESEND_FROM_EMAIL ??
				process.env.EMAIL_FROM ??
				"Nachee Events <onboarding@resend.dev>";

			for (const rawEmail of explicitRecipients) {
				const cleanEmail = rawEmail.trim().toLowerCase();
				if (suppressedSet.has(cleanEmail)) continue;
				try {
					const res = await fetch("https://api.resend.com/emails", {
						method: "POST",
						headers: {
							Authorization: `Bearer ${resendKey}`,
							"Content-Type": "application/json",
						},
						body: JSON.stringify({
							from,
							to: [cleanEmail],
							subject: parsed.data.subject,
							html: parsed.data.bodyMarkdown,
						}),
					});
					if (res.ok) {
						sentViaResend += 1;
						await db.insert(emailDeliveries).values({
							recipientEmail: cleanEmail,
							templateKey: parsed.data.templateKey,
							subject: parsed.data.subject,
							status: "sent",
						});
					}
				} catch {
					// Continue dispatching remaining recipients
				}
			}
		}

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? "system",
			actorRole: req.principal?.roles?.[0] ?? "admin",
			action: sendNow ? "campaign.sent" : "campaign.created",
			targetType: "email_campaign",
			targetId: created?.id ?? "unknown",
			requestId: req.requestId ?? "req",
			result: "success",
			redactedChanges: {
				segmentType: parsed.data.segmentType,
				templateKey: parsed.data.templateKey,
				sentViaResend,
			},
		});

		return { ...created, sentViaResend, liveResendConfigured: hasLiveResend };
	}

	@Post("admin/campaigns/test")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("notifications:manage")
	@ApiOperation({
		operationId: "adminSendTestCampaignEmail",
		summary: "Send a single test preview email via Resend",
	})
	async adminSendTestEmail(
		@Body() body: { to?: string; subject?: string; html?: string },
	) {
		const to = body?.to?.trim().toLowerCase() ?? "";
		if (!to?.includes("@")) {
			throw new BadRequestException("Provide a valid test recipient email.");
		}
		const resendKey = process.env.RESEND_API_KEY ?? "";
		const hasLiveResend =
			resendKey.startsWith("re_") &&
			!resendKey.includes("replace") &&
			!resendKey.includes("placeholder");

		if (!hasLiveResend) {
			return {
				sent: false,
				mode: "sandbox",
				to,
				message:
					"RESEND_API_KEY is not configured yet — test email logged in sandbox mode.",
			};
		}

		const from =
			process.env.RESEND_FROM_EMAIL ??
			process.env.EMAIL_FROM ??
			"Nachee Events <onboarding@resend.dev>";
		const res = await fetch("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${resendKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				from,
				to: [to],
				subject: `[Test] ${body?.subject?.trim() || "Nachee Events Preview"}`,
				html:
					body?.html ||
					"<p>This is a test preview from Nachee Events Email Studio.</p>",
			}),
		});

		return {
			sent: res.ok,
			mode: "resend_live",
			to,
			statusCode: res.status,
		};
	}

	// =========================================================================
	// ADMIN SYSTEM OPS: AUDIT, QUOTAS, CACHE STATUS & OUTBOX REPLAY (UI-ADM-14)
	// =========================================================================

	@Get("admin/system/overview")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("system:manage")
	@ApiOperation({
		operationId: "adminGetSystemOverview",
		summary:
			"Fetch operational system summary on explicit action: R2 10 GiB cap, publish projections, failed outbox events, and audit logs",
	})
	async adminGetSystemOverview() {
		const db = getDatabaseClient();
		const [storageRow, projections, failedOutbox, recentAudit] =
			await Promise.all([
				db
					.select({
						totalBytes: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)::bigint`,
					})
					.from(mediaAssets),
				db
					.select()
					.from(publishProjections)
					.orderBy(desc(publishProjections.publishedAt))
					.limit(20),
				db
					.select()
					.from(outboxEvents)
					.where(eq(outboxEvents.status, "failed"))
					.orderBy(desc(outboxEvents.createdAt))
					.limit(25),
				db
					.select()
					.from(auditLogs)
					.orderBy(desc(auditLogs.createdAt))
					.limit(50),
			]);

		const usedBytes = Number(storageRow[0]?.totalBytes ?? 0);
		return {
			r2Quota: {
				usedBytes,
				capBytes: R2_FREE_CAP_BYTES,
				percentUsed: Number(((usedBytes / R2_FREE_CAP_BYTES) * 100).toFixed(2)),
			},
			projections,
			failedOutbox,
			recentAudit,
		};
	}

	@Post("admin/system/outbox/:id/replay")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("system:manage")
	@ApiOperation({
		operationId: "adminReplayOutboxEvent",
		summary: "Re-queue a failed outbox event for idempotent dead-letter replay",
	})
	async adminReplayOutboxEvent(
		@Req() req: AuthenticatedRequest,
		@Param("id") id: string,
	) {
		const db = getDatabaseClient();
		const [updated] = await db
			.update(outboxEvents)
			.set({ status: "pending", attempts: 0, lastError: null })
			.where(eq(outboxEvents.id, id))
			.returning();

		if (!updated) {
			throw new NotFoundException("Outbox event not found");
		}

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? "system",
			actorRole: req.principal?.roles?.[0] ?? "admin",
			action: "outbox.replayed",
			targetType: "outbox_event",
			targetId: id,
			requestId: req.requestId ?? "req",
			result: "success",
		});

		return updated;
	}
}
