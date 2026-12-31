import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
	SetMetadata,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthenticatedRequest } from "./auth.types.js";

export const PERMISSIONS_KEY = "nachee:permissions";
export const REQUIRE_ADMIN_MFA_KEY = "nachee:require_admin_mfa";

export const RequirePermissions = (...permissions: string[]) =>
	SetMetadata(PERMISSIONS_KEY, permissions);

export const RequireAdminMfa = () => SetMetadata(REQUIRE_ADMIN_MFA_KEY, true);

/**
 * Deny-by-default server-side authentication guard (§16).
 */
@Injectable()
export class AuthGuard implements CanActivate {
	canActivate(context: ExecutionContext): boolean {
		const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
		if (!req.principal) {
			throw new UnauthorizedException({
				title: "Authentication Required",
				detail: "A valid authenticated session is required for this operation.",
			});
		}
		return true;
	}
}

/**
 * Server-side RBAC + mandatory Admin MFA enforcement guard (§16, FR-05).
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
	constructor(private readonly reflector: Reflector) {}

	canActivate(context: ExecutionContext): boolean {
		const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
		const principal = req.principal;
		if (!principal) {
			throw new UnauthorizedException({
				title: "Authentication Required",
				detail: "Authentication is required before permission checks.",
			});
		}

		const requireMfa = this.reflector.getAllAndOverride<boolean>(
			REQUIRE_ADMIN_MFA_KEY,
			[context.getHandler(), context.getClass()],
		);

		const enforceMfaEnrollment = process.env.ENFORCE_ADMIN_MFA === "true";
		if (
			requireMfa &&
			((principal.twoFactorEnabled && !principal.mfaVerified) ||
				(!principal.twoFactorEnabled && enforceMfaEnrollment))
		) {
			throw new ForbiddenException({
				title: "Admin MFA Required",
				detail:
					"Multi-factor authentication must be enabled and verified for administrative operations.",
			});
		}

		const requiredPermissions =
			this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
				context.getHandler(),
				context.getClass(),
			]) ?? [];

		if (
			requiredPermissions.length === 0 ||
			principal.roles.includes("super_admin")
		) {
			return true;
		}

		const hasAll = requiredPermissions.every((perm) =>
			principal.permissions.includes(perm),
		);
		if (!hasAll) {
			throw new ForbiddenException({
				title: "Insufficient Permissions",
				detail: "You do not have permission to perform this action.",
			});
		}

		return true;
	}
}
