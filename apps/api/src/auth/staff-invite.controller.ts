import crypto from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	accounts,
	and,
	auditLogs,
	createQueryDb,
	eq,
	roles,
	userRoles,
	users,
	verifications,
} from "@nachee/database";
import {
	BadRequestException,
	Body,
	Controller,
	Get,
	GoneException,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Post,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";

const acceptInviteSchema = z.object({
	token: z.string().min(16).max(200),
	password: z
		.string()
		.min(8, "Password must be at least 8 characters")
		.max(128)
		.refine((val) => /[A-Z]/.test(val) && /[a-z]/.test(val), {
			message: "Password must include uppercase and lowercase letters",
		})
		.refine((val) => /[0-9]/.test(val) || /[^A-Za-z0-9]/.test(val), {
			message: "Password must include at least one number or symbol",
		}),
});

interface InvitePayload {
	name: string;
	email: string;
	roleCode: string;
	invitedBy: string | null;
}

function hashBetterAuthPassword(password: string): string {
	const salt = crypto.randomBytes(16).toString("hex");
	const key = crypto
		.scryptSync(password.normalize("NFKC"), salt, 64, {
			N: 16384,
			r: 16,
			p: 1,
			maxmem: 128 * 16384 * 16 * 2,
		})
		.toString("hex");
	return `${salt}:${key}`;
}

@ApiTags("Staff Invitations")
@Controller("staff-invites")
export class StaffInviteController {
	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	@Get(":token")
	@ApiOperation({
		operationId: "verifyStaffInviteToken",
		summary: "Verify a one-time staff invitation token before password setup",
	})
	async verifyInvite(@Param("token") token: string) {
		const db = this.getDb();
		const identifier = `staff-invite:${token.trim()}`;
		const [record] = await db
			.select()
			.from(verifications)
			.where(eq(verifications.identifier, identifier))
			.limit(1);

		if (!record) {
			throw new NotFoundException(
				"This staff invitation link is invalid or has already been used.",
			);
		}
		if (record.expiresAt.getTime() <= Date.now()) {
			await db
				.delete(verifications)
				.where(eq(verifications.id, record.id))
				.catch(() => undefined);
			throw new GoneException(
				"This staff invitation link has expired. Ask a Super Admin to send a new invite.",
			);
		}

		let parsed: InvitePayload;
		try {
			parsed = JSON.parse(record.value) as InvitePayload;
		} catch {
			throw new BadRequestException("Corrupted invitation payload.");
		}

		return {
			valid: true,
			name: parsed.name,
			email: parsed.email,
			roleCode: parsed.roleCode,
			expiresAt: record.expiresAt.toISOString(),
		};
	}

	@Post("accept")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "acceptStaffInvite",
		summary:
			"Activate an invited staff account by setting their password and assigning their RBAC role",
	})
	async acceptInvite(
		@Body(new ZodValidationPipe(acceptInviteSchema))
		body: z.infer<typeof acceptInviteSchema>,
	) {
		const db = this.getDb();
		const identifier = `staff-invite:${body.token.trim()}`;
		const [record] = await db
			.select()
			.from(verifications)
			.where(eq(verifications.identifier, identifier))
			.limit(1);

		if (!record) {
			throw new NotFoundException(
				"This staff invitation link is invalid or has already been used.",
			);
		}
		if (record.expiresAt.getTime() <= Date.now()) {
			await db
				.delete(verifications)
				.where(eq(verifications.id, record.id))
				.catch(() => undefined);
			throw new GoneException(
				"This staff invitation link has expired. Ask a Super Admin to send a new invite.",
			);
		}

		let parsed: InvitePayload;
		try {
			parsed = JSON.parse(record.value) as InvitePayload;
		} catch {
			throw new BadRequestException("Corrupted invitation payload.");
		}

		const cleanEmail = parsed.email.trim().toLowerCase();
		const passwordHash = hashBetterAuthPassword(body.password);

		// 1. Upsert user account (email verified via invite ownership)
		const [existingUser] = await db
			.select()
			.from(users)
			.where(eq(users.email, cleanEmail))
			.limit(1);

		let userId: string;
		if (existingUser) {
			userId = existingUser.id;
			await db
				.update(users)
				.set({
					name: parsed.name,
					emailVerified: true,
					isActive: true,
					updatedAt: new Date(),
				})
				.where(eq(users.id, userId));
		} else {
			userId = `user_staff_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
			await db.insert(users).values({
				id: userId,
				name: parsed.name,
				email: cleanEmail,
				emailVerified: true,
				twoFactorEnabled: false,
				isActive: true,
			});
		}

		// 2. Upsert Better Auth credential password
		const [existingCred] = await db
			.select()
			.from(accounts)
			.where(
				and(eq(accounts.userId, userId), eq(accounts.providerId, "credential")),
			)
			.limit(1);

		if (existingCred) {
			await db
				.update(accounts)
				.set({ password: passwordHash, updatedAt: new Date() })
				.where(eq(accounts.id, existingCred.id));
		} else {
			await db.insert(accounts).values({
				id: `acct_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
				accountId: userId,
				providerId: "credential",
				userId,
				password: passwordHash,
			});
		}

		// 3. Assign the invited RBAC role
		const [roleRow] = await db
			.select()
			.from(roles)
			.where(eq(roles.code, parsed.roleCode))
			.limit(1);

		if (roleRow) {
			await db
				.insert(userRoles)
				.values({
					userId,
					roleId: roleRow.id,
					assignedBy: parsed.invitedBy ?? "system:invite",
				})
				.onConflictDoNothing();
		}

		// 4. Consume the one-time invite token
		await db.delete(verifications).where(eq(verifications.id, record.id));

		// 5. Append-only audit log
		await db.insert(auditLogs).values({
			actorUserId: userId,
			actorRole: parsed.roleCode,
			action: "admin.staff.invite_accepted",
			targetType: "user",
			targetId: userId,
			requestId: "staff-invite-accept",
			result: "success",
		});

		return {
			activated: true,
			email: cleanEmail,
			name: parsed.name,
			roleCode: parsed.roleCode,
		};
	}
}
