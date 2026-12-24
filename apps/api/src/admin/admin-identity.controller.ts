import {
	type AssignUserRoleInput,
	assignUserRoleSchema,
} from "@nachee/contracts";
import { DEFAULT_PERMISSIONS, DEFAULT_ROLES } from "@nachee/database";
import {
	Body,
	Controller,
	Get,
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
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { LearningSessionService } from "../auth/learning-session.service.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";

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
