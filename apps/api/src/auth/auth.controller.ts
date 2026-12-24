import {
	type ClaimLearningSessionInput,
	claimLearningSessionSchema,
	type TransferLearningSessionInput,
	transferLearningSessionSchema,
} from "@nachee/contracts";
import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBody,
	ApiCookieAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import { AuthGuard } from "./auth.guards.js";
import type { AuthenticatedRequest } from "./auth.types.js";
import { LearningSessionService } from "./learning-session.service.js";

@ApiTags("Identity & Sessions")
@ApiCookieAuth()
@Controller("me")
@UseGuards(AuthGuard)
export class MeController {
	constructor(private readonly learningSessions: LearningSessionService) {}

	@Get()
	@ApiOperation({
		operationId: "getCurrentUser",
		summary: "Get current authenticated identity and session status",
		description:
			"Returns the authenticated user's profile, server-assigned roles, permissions, MFA status, and active learning session state. Requires an active Better Auth session cookie.",
	})
	@ApiResponse({
		status: 200,
		description: "Authenticated user identity",
	})
	@ApiResponse({
		status: 401,
		description: "Missing or invalid session (RFC 9457 Problem Details)",
	})
	getMe(@Req() req: AuthenticatedRequest) {
		const principal = req.principal;
		if (!principal) return null;
		const activeLearningSession = this.learningSessions.getActiveSession(
			principal.userId,
		);
		return {
			userId: principal.userId,
			email: principal.email,
			name: principal.name,
			emailVerified: principal.emailVerified,
			twoFactorEnabled: principal.twoFactorEnabled,
			mfaVerified: principal.mfaVerified,
			roles: principal.roles,
			permissions: principal.permissions,
			activeLearningSession: activeLearningSession
				? {
						deviceLabel: activeLearningSession.deviceLabel,
						sessionGeneration: activeLearningSession.sessionGeneration,
						expiresAt: activeLearningSession.expiresAt.toISOString(),
					}
				: null,
		};
	}

	@Post("learning-session/claim")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "claimLearningSession",
		summary: "Claim the single active learning session for the current device",
		description:
			"Atomically claims the single active learning session for the authenticated learner. Returns 409 Conflict if another unexpired session is active on a different device; caller must then perform a verified transfer.",
	})
	@ApiBody({
		schema: {
			type: "object",
			required: ["browserBindingHash"],
			properties: {
				deviceLabel: { type: "string", example: "Chrome on Android" },
				browserBindingHash: { type: "string", minLength: 16 },
			},
		},
	})
	@ApiResponse({ status: 200, description: "Learning session claimed" })
	@ApiResponse({
		status: 409,
		description: "Competing active learning session exists on another device",
	})
	async claimLearningSession(
		@Req() req: AuthenticatedRequest,
		@Body(new ZodValidationPipe(claimLearningSessionSchema))
		body: ClaimLearningSessionInput,
	) {
		const principal = req.principal;
		if (!principal) return null;
		const session = await this.learningSessions.claimSession({
			userId: principal.userId,
			authSessionId: principal.authSessionId,
			deviceLabel: body.deviceLabel,
			browserBindingHash: body.browserBindingHash,
		});
		return {
			sessionGeneration: session.sessionGeneration,
			deviceLabel: session.deviceLabel,
			expiresAt: session.expiresAt.toISOString(),
		};
	}

	@Post("learning-session/transfer")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "transferLearningSession",
		summary: "Transfer active learning session after verification",
		description:
			"Verifies the learner's transfer code, rotates session generation, revokes future playback renewals for the previous device, and records an audit entry. Already-issued R2 bearer URLs remain usable until their bounded expiry.",
	})
	@ApiBody({
		schema: {
			type: "object",
			required: ["verificationCode", "browserBindingHash"],
			properties: {
				verificationCode: { type: "string", minLength: 6 },
				deviceLabel: { type: "string", example: "Safari on iOS" },
				browserBindingHash: { type: "string", minLength: 16 },
			},
		},
	})
	@ApiResponse({ status: 200, description: "Session transferred successfully" })
	async transferLearningSession(
		@Req() req: AuthenticatedRequest,
		@Body(new ZodValidationPipe(transferLearningSessionSchema))
		body: TransferLearningSessionInput,
	) {
		const principal = req.principal;
		if (!principal) return null;
		const result = await this.learningSessions.transferSession({
			userId: principal.userId,
			newAuthSessionId: principal.authSessionId,
			verificationCode: body.verificationCode,
			deviceLabel: body.deviceLabel,
			browserBindingHash: body.browserBindingHash,
		});
		return {
			sessionGeneration: result.session.sessionGeneration,
			deviceLabel: result.session.deviceLabel,
			expiresAt: result.session.expiresAt.toISOString(),
			revokedPreviousSession: Boolean(result.revokedAuthSessionId),
		};
	}

	@Delete("learning-session")
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		operationId: "revokeLearningSession",
		summary: "Release the current device's active learning session",
		description:
			"Revokes the caller's active learning session so another device can claim learning access cleanly.",
	})
	@ApiResponse({ status: 204, description: "Learning session released" })
	async revokeLearningSession(@Req() req: AuthenticatedRequest) {
		const principal = req.principal;
		if (!principal) return;
		await this.learningSessions.revokeSession(
			principal.userId,
			principal.authSessionId,
		);
	}
}
