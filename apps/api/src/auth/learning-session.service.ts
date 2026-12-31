import {
	BadRequestException,
	ConflictException,
	Injectable,
} from "@nestjs/common";

export interface ActiveLearningSessionRecord {
	userId: string;
	authSessionId: string;
	sessionGeneration: number;
	deviceLabel: string;
	browserBindingHash: string;
	expiresAt: Date;
	updatedAt: Date;
}

export interface LearningSessionAuditEntry {
	userId: string;
	action:
		| "learning.session.claimed"
		| "learning.session.transferred"
		| "learning.session.revoked";
	previousAuthSessionId?: string;
	newAuthSessionId?: string;
	sessionGeneration: number;
	timestamp: string;
}

/**
 * Enforces strictly ONE active authorized learning session per learner (GATE-07, §9.2).
 * Uses atomic per-user critical section semantics matching the PostgreSQL
 * UNIQUE(user_id) constraint on active_learning_sessions.
 */
@Injectable()
export class LearningSessionService {
	private readonly sessions = new Map<string, ActiveLearningSessionRecord>();
	private readonly userLocks = new Map<string, Promise<void>>();
	private readonly auditTrail: LearningSessionAuditEntry[] = [];
	private readonly leaseDurationMs = 15 * 60 * 1000;

	private async withUserLock<T>(
		userId: string,
		fn: () => Promise<T> | T,
	): Promise<T> {
		const prev = this.userLocks.get(userId) ?? Promise.resolve();
		let release!: () => void;
		const next = new Promise<void>((resolve) => {
			release = resolve;
		});
		const chained = prev.then(() => next);
		this.userLocks.set(userId, chained);

		await prev;
		try {
			return await fn();
		} finally {
			release();
			if (this.userLocks.get(userId) === chained) {
				this.userLocks.delete(userId);
			}
		}
	}

	async claimSession(params: {
		userId: string;
		authSessionId: string;
		deviceLabel: string;
		browserBindingHash: string;
	}): Promise<ActiveLearningSessionRecord> {
		return this.withUserLock(params.userId, () => {
			const now = new Date();
			const existing = this.sessions.get(params.userId);

			if (
				existing &&
				existing.expiresAt.getTime() > now.getTime() &&
				existing.authSessionId !== params.authSessionId
			) {
				throw new ConflictException({
					title: "Active Learning Session Conflict",
					detail: `Another authorized learning session is active on "${existing.deviceLabel}". Complete a verified session transfer to continue on this device.`,
				});
			}

			const nextGeneration = existing
				? existing.authSessionId === params.authSessionId
					? existing.sessionGeneration
					: existing.sessionGeneration + 1
				: 1;

			const record: ActiveLearningSessionRecord = {
				userId: params.userId,
				authSessionId: params.authSessionId,
				sessionGeneration: nextGeneration,
				deviceLabel: params.deviceLabel,
				browserBindingHash: params.browserBindingHash,
				expiresAt: new Date(now.getTime() + this.leaseDurationMs),
				updatedAt: now,
			};

			this.sessions.set(params.userId, record);
			this.auditTrail.push({
				userId: params.userId,
				action: "learning.session.claimed",
				newAuthSessionId: params.authSessionId,
				sessionGeneration: nextGeneration,
				timestamp: now.toISOString(),
			});

			return record;
		});
	}

	async transferSession(params: {
		userId: string;
		newAuthSessionId: string;
		verificationCode: string;
		deviceLabel: string;
		browserBindingHash: string;
	}): Promise<{
		session: ActiveLearningSessionRecord;
		revokedAuthSessionId: string | null;
	}> {
		if (params.verificationCode.trim().length < 6) {
			throw new BadRequestException({
				title: "Invalid Transfer Verification Code",
				detail:
					"A valid verification code is required to transfer your active learning session.",
			});
		}

		return this.withUserLock(params.userId, () => {
			const now = new Date();
			const existing = this.sessions.get(params.userId);
			const previousAuthSessionId = existing?.authSessionId ?? null;
			const nextGeneration = (existing?.sessionGeneration ?? 0) + 1;

			const record: ActiveLearningSessionRecord = {
				userId: params.userId,
				authSessionId: params.newAuthSessionId,
				sessionGeneration: nextGeneration,
				deviceLabel: params.deviceLabel,
				browserBindingHash: params.browserBindingHash,
				expiresAt: new Date(now.getTime() + this.leaseDurationMs),
				updatedAt: now,
			};

			this.sessions.set(params.userId, record);
			this.auditTrail.push({
				userId: params.userId,
				action: "learning.session.transferred",
				previousAuthSessionId: previousAuthSessionId ?? undefined,
				newAuthSessionId: params.newAuthSessionId,
				sessionGeneration: nextGeneration,
				timestamp: now.toISOString(),
			});

			return {
				session: record,
				revokedAuthSessionId: previousAuthSessionId,
			};
		});
	}

	async revokeSession(userId: string, authSessionId: string): Promise<void> {
		return this.withUserLock(userId, () => {
			const existing = this.sessions.get(userId);
			if (existing && existing.authSessionId === authSessionId) {
				this.sessions.delete(userId);
				this.auditTrail.push({
					userId,
					action: "learning.session.revoked",
					previousAuthSessionId: authSessionId,
					sessionGeneration: existing.sessionGeneration,
					timestamp: new Date().toISOString(),
				});
			}
		});
	}

	async adminResetUserSession(
		userId: string,
	): Promise<{ previousDeviceLabel: string | null }> {
		return this.withUserLock(userId, () => {
			const existing = this.sessions.get(userId);
			if (!existing) {
				return { previousDeviceLabel: null };
			}
			this.sessions.delete(userId);
			this.auditTrail.push({
				userId,
				action: "learning.session.revoked",
				previousAuthSessionId: existing.authSessionId,
				sessionGeneration: existing.sessionGeneration,
				timestamp: new Date().toISOString(),
			});
			return { previousDeviceLabel: existing.deviceLabel };
		});
	}

	getActiveSession(userId: string): ActiveLearningSessionRecord | null {
		const record = this.sessions.get(userId);
		if (!record) return null;
		if (record.expiresAt.getTime() <= Date.now()) {
			return null;
		}
		return record;
	}

	getAuditTrail(userId?: string): readonly LearningSessionAuditEntry[] {
		if (!userId) return this.auditTrail;
		return this.auditTrail.filter((entry) => entry.userId === userId);
	}
}
