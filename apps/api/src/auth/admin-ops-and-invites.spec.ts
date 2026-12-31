import "reflect-metadata";
import { updateSiteSettingsSchema } from "@nachee/contracts";
import { ForbiddenException } from "@nestjs/common";
import { PATH_METADATA } from "@nestjs/common/constants.js";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { AdminCmsController } from "../cms/admin-cms.controller.js";
import {
	PERMISSIONS_KEY,
	PermissionsGuard,
	REQUIRE_ADMIN_MFA_KEY,
} from "./auth.guards.js";
import type { AuthenticatedPrincipal } from "./auth.types.js";
import { LearningSessionService } from "./learning-session.service.js";
import { StaffInviteController } from "./staff-invite.controller.js";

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
	} as unknown as Parameters<PermissionsGuard["canActivate"]>[0];

	return { reflector, context };
}

describe("Admin Operations, Learner Session Reset, Staff Invites & CMS Route Contracts", () => {
	it("allows admin support to reset a locked learner session so they can log in on a replacement device", async () => {
		const service = new LearningSessionService();

		await service.claimSession({
			userId: "learner-lost-phone",
			authSessionId: "sess-lost-iphone",
			deviceLabel: "iPhone 15 Safari",
			browserBindingHash: "hash-lost-iphone-1234567890",
		});

		const resetResult =
			await service.adminResetUserSession("learner-lost-phone");
		expect(resetResult.previousDeviceLabel).toBe("iPhone 15 Safari");
		expect(service.getActiveSession("learner-lost-phone")).toBeNull();

		// Replacement device can now claim without ConflictException
		const newSession = await service.claimSession({
			userId: "learner-lost-phone",
			authSessionId: "sess-new-laptop",
			deviceLabel: "MacBook Chrome",
			browserBindingHash: "hash-new-laptop-0987654321",
		});
		expect(newSession.deviceLabel).toBe("MacBook Chrome");

		const audit = service.getAuditTrail("learner-lost-phone");
		expect(
			audit.some((entry) => entry.action === "learning.session.revoked"),
		).toBe(true);
	});

	it("returns null previousDeviceLabel when resetting a learner with no active session", async () => {
		const service = new LearningSessionService();
		const res = await service.adminResetUserSession("learner-no-session");
		expect(res.previousDeviceLabel).toBeNull();
	});

	it("grants super_admin bypass for granular permissions while still enforcing MFA when enabled", () => {
		const superAdmin: AuthenticatedPrincipal = {
			userId: "super-1",
			email: "admin@nachee-events.com",
			name: "Super Admin",
			authSessionId: "sess-sa",
			emailVerified: true,
			twoFactorEnabled: false,
			mfaVerified: false,
			roles: ["super_admin"],
			permissions: [],
		};

		const allowed = createMockContext(superAdmin, {
			[REQUIRE_ADMIN_MFA_KEY]: true,
			[PERMISSIONS_KEY]: ["courses.write", "cms.write"],
		});
		expect(
			new PermissionsGuard(allowed.reflector).canActivate(allowed.context),
		).toBe(true);

		// When 2FA is enabled on super_admin but not verified in session, MFA still blocks
		const mfaUnverified = createMockContext(
			{ ...superAdmin, twoFactorEnabled: true, mfaVerified: false },
			{
				[REQUIRE_ADMIN_MFA_KEY]: true,
				[PERMISSIONS_KEY]: ["courses.write"],
			},
		);
		expect(() =>
			new PermissionsGuard(mfaUnverified.reflector).canActivate(
				mfaUnverified.context,
			),
		).toThrow(ForbiddenException);
	});

	it("mounts AdminCmsController at /admin/cms and StaffInviteController outside /auth", () => {
		const cmsPath = Reflect.getMetadata(PATH_METADATA, AdminCmsController);
		const invitePath = Reflect.getMetadata(
			PATH_METADATA,
			StaffInviteController,
		);

		expect(cmsPath).toBe("admin/cms");
		expect(invitePath).toBe("staff-invites");
		expect(String(invitePath).startsWith("auth")).toBe(false);
	});

	it("validates Navigation & Brand site settings payload (including WhatsApp verification)", () => {
		const parsed = updateSiteSettingsSchema.safeParse({
			businessName: "Nachee Events",
			contactPhone: "+234185238828",
			whatsappVerified: true,
			instagramUrl: "https://www.instagram.com/nachee_events/",
			whatsappDefaultMessage:
				"Hello Nachee Events, I would like a consultation.",
			brandTokens: {
				primary: "#3B1554",
				accent: "#EC4899",
			},
		});
		expect(parsed.success).toBe(true);
	});
});
