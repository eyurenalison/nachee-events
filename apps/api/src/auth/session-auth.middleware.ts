import { parseServerEnv } from "@nachee/config";
import {
	createQueryDb,
	eq,
	permissions,
	rolePermissions,
	roles,
	userRoles,
} from "@nachee/database";
import { Injectable, type NestMiddleware } from "@nestjs/common";
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "./auth.types.js";
import { createBetterAuthInstance } from "./better-auth.config.js";

/**
 * Resolves the Better Auth HttpOnly session cookie into `req.principal`
 * along with database-backed RBAC roles and permissions.
 *
 * Neon-safe optimization:
 * - Immediately bypasses health probes and anonymous requests with no session cookie
 *   so public traffic never triggers extra DB queries.
 */
@Injectable()
export class SessionAuthMiddleware implements NestMiddleware {
	async use(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
		const path = req.originalUrl ?? req.url ?? "";
		if (path.startsWith("/v1/health") || path.startsWith("/v1/auth")) {
			next();
			return;
		}

		const cookieHeader = req.headers.cookie;
		if (!cookieHeader?.includes("better-auth.session_token")) {
			next();
			return;
		}

		try {
			const env = parseServerEnv();
			const auth = createBetterAuthInstance(env);
			const sessionResult = await auth.api.getSession({
				headers: fromNodeHeaders(req.headers),
			});

			if (sessionResult?.user && sessionResult?.session) {
				const db = createQueryDb({
					url: env.DATABASE_URL,
					driver: env.DATABASE_DRIVER,
				});

				const assignedRoles = await db
					.select({
						roleId: roles.id,
						roleCode: roles.code,
					})
					.from(userRoles)
					.innerJoin(roles, eq(userRoles.roleId, roles.id))
					.where(eq(userRoles.userId, sessionResult.user.id));

				const roleCodes = assignedRoles.map((r) => r.roleCode);
				const permSet = new Set<string>();

				for (const r of assignedRoles) {
					const perms = await db
						.select({ code: permissions.code })
						.from(rolePermissions)
						.innerJoin(
							permissions,
							eq(rolePermissions.permissionId, permissions.id),
						)
						.where(eq(rolePermissions.roleId, r.roleId));
					for (const p of perms) {
						permSet.add(p.code);
					}
				}

				const userRecord = sessionResult.user as {
					id: string;
					email: string;
					name: string;
					emailVerified: boolean;
					twoFactorEnabled?: boolean | null;
				};

				req.principal = {
					userId: userRecord.id,
					email: userRecord.email,
					name: userRecord.name,
					authSessionId: sessionResult.session.id,
					emailVerified: Boolean(userRecord.emailVerified),
					twoFactorEnabled: Boolean(userRecord.twoFactorEnabled),
					mfaVerified: Boolean(userRecord.twoFactorEnabled),
					roles: roleCodes,
					permissions: Array.from(permSet),
				};
			}
		} catch {
			// Invalid or expired session cookie; treat as unauthenticated
		}

		next();
	}
}
