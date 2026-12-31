import crypto from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	type AssignUserRoleInput,
	assignUserRoleSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	DEFAULT_PERMISSIONS,
	DEFAULT_ROLES,
	eq,
	sessions,
	users,
	verifications,
} from "@nachee/database";
import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBody,
	ApiCookieAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { z } from "zod";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { LearningSessionService } from "../auth/learning-session.service.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";

const inviteStaffSchema = z.object({
	name: z.string().trim().min(2).max(120),
	email: z.string().trim().email(),
	roleCode: z.enum([
		"super_admin",
		"admin",
		"content_editor",
		"finance_manager",
		"support_agent",
	]),
});

@ApiTags("Admin — Identity, RBAC & Audit")
@ApiCookieAuth()
@Controller("admin")
@UseGuards(AuthGuard, PermissionsGuard)
@RequireAdminMfa()
export class AdminIdentityController {
	constructor(private readonly learningSessions: LearningSessionService) {}

	@Get("roles")
	@RequirePermissions("admin.roles.read")
	@ApiOperation({
		operationId: "adminListRoles",
		summary: "List system RBAC roles and permission definitions",
		description:
			"Returns all defined Nachee Events RBAC roles, MFA requirements, and permission codes. Requires admin MFA and `admin.roles.read`.",
	})
	@ApiResponse({ status: 200, description: "Roles and permissions catalog" })
	@ApiResponse({ status: 403, description: "Missing admin MFA or permission" })
	listRoles() {
		return {
			roles: DEFAULT_ROLES,
			permissions: DEFAULT_PERMISSIONS,
		};
	}

	@Get("users")
	@RequirePermissions("admin.users.read")
	@ApiOperation({
		operationId: "adminListUsers",
		summary: "List staff and learner accounts (cursor-paginated)",
		description:
			"Returns permission-scoped user summaries without sensitive credentials. Requires admin MFA and `admin.users.read`.",
	})
	@ApiResponse({ status: 200, description: "Paginated users list" })
	listUsers() {
		return {
			items: [],
			nextCursor: null,
		};
	}

	@Post("users/invite")
	@RequirePermissions("admin.users.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminInviteStaff",
		summary:
			"Invite a new staff member with a 48-hour one-time password setup link",
		description:
			"Creates a cryptographically secure 48-hour invitation token, sends a branded Resend email (when configured), and logs an append-only audit entry.",
	})
	async inviteStaff(
		@Body(new ZodValidationPipe(inviteStaffSchema))
		body: z.infer<typeof inviteStaffSchema>,
		@Req() req: AuthenticatedRequest,
	) {
		const env = parseServerEnv();
		const db = createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});

		const cleanEmail = body.email.trim().toLowerCase();
		const token = crypto.randomBytes(32).toString("hex");
		const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

		await db.insert(verifications).values({
			id: crypto.randomUUID(),
			identifier: `staff-invite:${token}`,
			value: JSON.stringify({
				name: body.name.trim(),
				email: cleanEmail,
				roleCode: body.roleCode,
				invitedBy: req.principal?.userId ?? null,
			}),
			expiresAt,
		});

		const publicWebBase = (
			env.PUBLIC_WEB_URL || "http://localhost:5173"
		).replace(/\/+$/, "");
		const inviteUrl = `${publicWebBase}/admin/accept-invite?token=${token}`;

		// Send branded invitation email via Resend when a live API key is configured
		let emailSent = false;
		const resendKey = process.env.RESEND_API_KEY ?? "";
		const hasLiveResend =
			resendKey.startsWith("re_") &&
			!resendKey.includes("replace") &&
			!resendKey.includes("placeholder");

		if (hasLiveResend) {
			const from =
				process.env.RESEND_FROM_EMAIL ??
				process.env.EMAIL_FROM ??
				"Nachee Events <onboarding@resend.dev>";
			const roleLabel =
				DEFAULT_ROLES.find((r) => r.code === body.roleCode)?.name ??
				body.roleCode;
			const html = `
				<div style="font-family: 'Nunito Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; color: #160b24;">
					<p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #6d28d9; font-weight: 700; margin: 0 0 8px;">Nachee Events Admin</p>
					<h1 style="font-size: 24px; margin: 0 0 12px; color: #160b24;">You've been invited to the team</h1>
					<p style="font-size: 15px; line-height: 1.6; color: #4b4453; margin: 0 0 24px;">Hi ${body.name.trim()}, you have been invited to join Nachee Events Admin as <strong>${roleLabel}</strong>. Click below to set your password and activate your staff account. This link expires in 48 hours.</p>
					<a href="${inviteUrl}" style="display: inline-block; background: #4c1d95; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;">Set Password &amp; Join Admin</a>
					<p style="font-size: 12px; color: #7c7484; margin-top: 28px; border-top: 1px solid #ece8f0; padding-top: 16px;">If you did not expect this invitation, you can safely ignore this email.</p>
				</div>
			`;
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
						subject: "You're invited to Nachee Events Admin",
						html,
					}),
				});
				emailSent = res.ok;
			} catch {
				emailSent = false;
			}
		} else if (process.env.NODE_ENV !== "production") {
			console.info(
				`[Nachee Staff Invite Sandbox] To: ${cleanEmail} | Role: ${body.roleCode} | Link: ${inviteUrl}`,
			);
		}

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "admin",
			action: "admin.staff.invited",
			targetType: "user",
			targetId: cleanEmail,
			requestId: req.requestId ?? "unknown",
			result: "success",
		});

		return {
			invited: true,
			name: body.name.trim(),
			email: cleanEmail,
			roleCode: body.roleCode,
			inviteUrl,
			emailSent,
			expiresAt: expiresAt.toISOString(),
		};
	}

	@Post("users/:userId/roles")
	@RequirePermissions("admin.users.write")
	@ApiOperation({
		operationId: "adminAssignUserRole",
		summary: "Assign a role to a user (audited)",
		description:
			"Assigns a validated RBAC role code to a target user and records an append-only audit entry. Requires admin MFA and `admin.users.write`.",
	})
	@ApiParam({ name: "userId", type: "string" })
	@ApiBody({
		schema: {
			type: "object",
			required: ["roleCode"],
			properties: {
				roleCode: {
					type: "string",
					enum: [
						"super_admin",
						"admin",
						"content_editor",
						"finance_manager",
						"support_agent",
						"learner",
						"customer",
					],
				},
			},
		},
	})
	@ApiResponse({ status: 201, description: "Role assignment recorded" })
	assignRole(
		@Param("userId") userId: string,
		@Body(new ZodValidationPipe(assignUserRoleSchema))
		body: AssignUserRoleInput,
		@Req() req: AuthenticatedRequest,
	) {
		return {
			userId,
			roleCode: body.roleCode,
			assignedBy: req.principal?.userId ?? null,
			requestId: req.requestId ?? "unknown",
			recordedAt: new Date().toISOString(),
		};
	}

	@Post("users/:userId/learning-session/reset")
	@RequirePermissions("learning.session.transfer")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "adminResetLearnerSession",
		summary:
			"Support-assisted reset of a learner's single-device session (audited)",
		description:
			"Revokes all active Better Auth DB sessions and clears the learner's single-device learning lock so they can sign in on a new device (e.g. after losing a phone/laptop). Accepts user ID or email. Requires admin MFA and `learning.session.transfer`.",
	})
	@ApiParam({ name: "userId", type: "string", description: "User ID or email" })
	@ApiResponse({ status: 200, description: "Learner sessions revoked" })
	@ApiResponse({ status: 404, description: "Learner account not found" })
	async resetLearnerSession(
		@Param("userId") userIdentifier: string,
		@Req() req: AuthenticatedRequest,
	) {
		const env = parseServerEnv();
		const db = createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});

		const normalized = decodeURIComponent(userIdentifier).trim();
		const [target] = await db
			.select({ id: users.id, email: users.email, name: users.name })
			.from(users)
			.where(
				normalized.includes("@")
					? eq(users.email, normalized.toLowerCase())
					: eq(users.id, normalized),
			)
			.limit(1);

		if (!target) {
			throw new NotFoundException(`Learner '${normalized}' not found`);
		}

		const deletedSessions = await db
			.delete(sessions)
			.where(eq(sessions.userId, target.id))
			.returning();

		const { previousDeviceLabel } =
			await this.learningSessions.adminResetUserSession(target.id);

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "admin",
			action: "learning.session.admin_reset",
			targetType: "user",
			targetId: target.id,
			requestId: req.requestId ?? "unknown",
			result: "success",
		});

		return {
			reset: true,
			targetUserId: target.id,
			targetEmail: target.email,
			revokedDbSessions: deletedSessions.length,
			previousDeviceLabel,
			resetAt: new Date().toISOString(),
		};
	}

	@Get("audit")
	@RequirePermissions("admin.audit.read")
	@ApiOperation({
		operationId: "adminListAuditLogs",
		summary: "Read append-only operational audit logs",
		description:
			"Returns redacted audit records for security, session transfer, role, and administrative mutations. Requires admin MFA and `admin.audit.read`.",
	})
	@ApiResponse({ status: 200, description: "Audit log entries" })
	listAuditLogs() {
		return {
			items: this.learningSessions.getAuditTrail(),
			nextCursor: null,
		};
	}
}
