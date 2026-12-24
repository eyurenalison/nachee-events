import {
	ConflictException,
	ForbiddenException,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { HealthController } from "../health/health.controller.js";
import {
	AuthGuard,
	PERMISSIONS_KEY,
	PermissionsGuard,
	REQUIRE_ADMIN_MFA_KEY,
} from "./auth.guards.js";
import type { AuthenticatedPrincipal } from "./auth.types.js";
import { LearningSessionService } from "./learning-session.service.js";

function createMockContext(
	principal: AuthenticatedPrincipal | undefined,
	metadata: Record<string, unknown> = {},
) {
	const reflector = {
		getAllAndOverride: (key: string) => metadata[key],
	} as unknown as Reflector;

	const context = {
		getHandler: () => ({}),
		getClass: () => ({}),
		switchToHttp: () => ({
			getRequest: () => ({ principal }),
		}),
	} as unknown as Parameters<AuthGuard["canActivate"]>[0];

	return { reflector, context };
}

describe("Phase 3 — Security, RBAC, Admin MFA & Single Active Learning Session", () => {
	it("enforces strictly ONE active learning session under concurrent login race (GATE-07)", async () => {
		const service = new LearningSessionService();

		const results = await Promise.allSettled([
			service.claimSession({
				userId: "learner-1",
				authSessionId: "sess-device-a",
				deviceLabel: "Chrome on Android",
				browserBindingHash: "hash-device-a-1234567890",
			}),
			service.claimSession({
				userId: "learner-1",
				authSessionId: "sess-device-b",
				deviceLabel: "Safari on iOS",
				browserBindingHash: "hash-device-b-0987654321",
			}),
		]);

		const fulfilled = results.filter((r) => r.status === "fulfilled");
		const rejected = results.filter((r) => r.status === "rejected");

		expect(fulfilled).toHaveLength(1);
		expect(rejected).toHaveLength(1);
		expect(
			rejected[0]?.status === "rejected" && rejected[0].reason,
		).toBeInstanceOf(ConflictException);
	});

	it("supports verified session transfer, increments generation, revokes old session, and audits", async () => {
		const service = new LearningSessionService();

		const initial = await service.claimSession({
			userId: "learner-2",
			authSessionId: "sess-old",
			deviceLabel: "Desktop Chrome",
			browserBindingHash: "hash-old-1234567890123456",
		});
		expect(initial.sessionGeneration).toBe(1);

		const transfer = await service.transferSession({
			userId: "learner-2",
			newAuthSessionId: "sess-new",
			verificationCode: "849201",
			deviceLabel: "iPhone Safari",
			browserBindingHash: "hash-new-1234567890123456",
		});

		expect(transfer.revokedAuthSessionId).toBe("sess-old");
		expect(transfer.session.sessionGeneration).toBe(2);
		expect(transfer.session.authSessionId).toBe("sess-new");

		// Old device is now blocked on renewal/claim
		await expect(
			service.claimSession({
				userId: "learner-2",
				authSessionId: "sess-old",
				deviceLabel: "Desktop Chrome",
				browserBindingHash: "hash-old-1234567890123456",
			}),
		).rejects.toBeInstanceOf(ConflictException);

		const audit = service.getAuditTrail("learner-2");
		expect(audit.some((e) => e.action === "learning.session.transferred")).toBe(
			true,
		);
	});

	it("enforces deny-by-default auth, mandatory admin MFA, and RBAC permissions", () => {
		const authGuard = new AuthGuard();
		const unauth = createMockContext(undefined);
		expect(() => authGuard.canActivate(unauth.context)).toThrow(
			UnauthorizedException,
		);

		// Admin without MFA verified is rejected
		const noMfa = createMockContext(
			{
				userId: "adm-1",
				email: "admin@nachee.test",
				name: "Admin",
				authSessionId: "s1",
				emailVerified: true,
				twoFactorEnabled: true,
				mfaVerified: false,
				roles: ["admin"],
				permissions: ["admin.users.read"],
			},
			{
				[REQUIRE_ADMIN_MFA_KEY]: true,
				[PERMISSIONS_KEY]: ["admin.users.read"],
			},
		);
		const permGuardNoMfa = new PermissionsGuard(noMfa.reflector);
		expect(() => permGuardNoMfa.canActivate(noMfa.context)).toThrow(
			ForbiddenException,
		);

		// Admin with MFA verified but missing permission is rejected
		const missingPerm = createMockContext(
			{
				userId: "adm-1",
				email: "admin@nachee.test",
				name: "Admin",
				authSessionId: "s1",
				emailVerified: true,
				twoFactorEnabled: true,
				mfaVerified: true,
				roles: ["content_editor"],
				permissions: ["cms.publish"],
			},
			{
				[REQUIRE_ADMIN_MFA_KEY]: true,
				[PERMISSIONS_KEY]: ["finance.refund"],
			},
		);
		const permGuardMissing = new PermissionsGuard(missingPerm.reflector);
		expect(() => permGuardMissing.canActivate(missingPerm.context)).toThrow(
			ForbiddenException,
		);

		// Admin with MFA verified and required permission succeeds
		const authorized = createMockContext(
			{
				userId: "adm-1",
				email: "admin@nachee.test",
				name: "Admin",
				authSessionId: "s1",
				emailVerified: true,
				twoFactorEnabled: true,
				mfaVerified: true,
				roles: ["super_admin"],
				permissions: ["admin.users.read", "finance.refund"],
			},
			{
				[REQUIRE_ADMIN_MFA_KEY]: true,
				[PERMISSIONS_KEY]: ["admin.users.read"],
			},
		);
		const permGuardOk = new PermissionsGuard(authorized.reflector);
		expect(permGuardOk.canActivate(authorized.context)).toBe(true);
	});

	it("returns /health/live without waking the database", () => {
		const health = new HealthController();
		const res = health.live();
		expect(res.status).toBe("ok");
		expect(res.dbChecked).toBe(false);
	});
});
