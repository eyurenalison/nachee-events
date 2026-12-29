import crypto from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	completeMediaUploadSchema,
	type InitMediaUploadInput,
	initMediaUploadSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	desc,
	eq,
	mediaAssets,
	ne,
	sql,
} from "@nachee/database";
import {
	Body,
	ConflictException,
	Controller,
	Get,
	NotFoundException,
	Param,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";

/**
 * R2 Standard Free-Only MVP shared allowance: 10 GB-month across all buckets (§19.4, ARC-18).
 */
export const R2_FREE_CAP_BYTES = 10 * 1024 * 1024 * 1024; // 10 GiB

export function evaluateR2Quota(usedBytes: number, requestedBytes = 0) {
	const projectedBytes = usedBytes + requestedBytes;
	const usagePercent = Number(
		((usedBytes / R2_FREE_CAP_BYTES) * 100).toFixed(2),
	);
	const projectedPercent = Number(
		((projectedBytes / R2_FREE_CAP_BYTES) * 100).toFixed(2),
	);
	const alertLevel =
		projectedBytes > R2_FREE_CAP_BYTES
			? "cap_reached"
			: projectedPercent >= 85
				? "critical_85"
				: projectedPercent >= 70
					? "warning_70"
					: "ok";

	return {
		usedBytes,
		capBytes: R2_FREE_CAP_BYTES,
		usagePercent,
		projectedPercent,
		alertLevel,
		uploadsAllowed: projectedBytes <= R2_FREE_CAP_BYTES,
	};
}

@ApiTags("Admin Media & R2 Quota")
@ApiCookieAuth("nachee.session_token")
@UseGuards(AuthGuard, PermissionsGuard)
@RequireAdminMfa()
@Controller("admin/media")
export class MediaController {
	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	private async getUsedBytes(): Promise<number> {
		const db = this.getDb();
		const [row] = await db
			.select({
				total: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)::bigint`,
			})
			.from(mediaAssets)
			.where(ne(mediaAssets.status, "archived"));
		return Number(row?.total ?? 0);
	}

	@Get("quota")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminGetMediaQuota",
		summary:
			"Inspect R2 Standard 10 GB-month shared storage quota and 70%/85% admission alert status",
	})
	async getQuota() {
		const usedBytes = await this.getUsedBytes();
		return evaluateR2Quota(usedBytes);
	}

	@Get()
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListMediaAssets",
		summary: "List media library assets with alt text and status",
	})
	async listMedia() {
		const db = this.getDb();
		const assets = await db
			.select()
			.from(mediaAssets)
			.orderBy(desc(mediaAssets.createdAt));
		const quota = evaluateR2Quota(await this.getUsedBytes());
		return { assets, quota };
	}

	@Post("uploads/init")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminInitMediaUpload",
		summary:
			"Initialize a direct browser-to-R2 media upload after validating file type, size, and 10 GB quota cap",
	})
	async initUpload(
		@Body(new ZodValidationPipe(initMediaUploadSchema))
		body: InitMediaUploadInput,
		@Req() req: AuthenticatedRequest,
	) {
		const usedBytes = await this.getUsedBytes();
		const quota = evaluateR2Quota(usedBytes, body.sizeBytes);
		if (!quota.uploadsAllowed) {
			throw new ConflictException(
				"Upload blocked: projected storage exceeds the 10 GB-month R2 free-allowance ceiling. Archive unused assets or approve storage expansion.",
			);
		}

		const safeName = body.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
		const storageKey = `${body.bucket}/${new Date().getUTCFullYear()}/${crypto.randomUUID()}-${safeName}`;
		const env = parseServerEnv();
		const publicOrigin = process.env.R2_PUBLIC_BASE_URL ?? env.PUBLIC_WEB_URL;
		const publicUrl =
			body.bucket === "public" ? `${publicOrigin}/${storageKey}` : null;

		const db = this.getDb();
		const [asset] = await db
			.insert(mediaAssets)
			.values({
				storageKey,
				bucket: body.bucket,
				publicUrl,
				fileName: body.fileName,
				mimeType: body.mimeType,
				sizeBytes: body.sizeBytes,
				altText: body.altText,
				status: "pending",
				uploadedByUserId: req.principal?.userId ?? null,
			})
			.returning();

		return {
			asset,
			upload: {
				method: "PUT",
				storageKey,
				// Presigned R2 PUT URL wired via @aws-sdk/s3-request-presigner once real R2 credentials are provisioned
				presignedUrl: `${publicOrigin}/r2-upload-stub/${storageKey}`,
				expiresInSeconds: 900,
			},
			quota,
		};
	}

	@Post("uploads/:id/complete")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminCompleteMediaUpload",
		summary: "Mark a direct-to-R2 media upload as ready for CMS publishing",
	})
	async completeUpload(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(completeMediaUploadSchema))
		body: { width?: number; height?: number; altText?: string },
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [updated] = await db
			.update(mediaAssets)
			.set({
				status: "ready",
				...(body.width ? { width: body.width } : {}),
				...(body.height ? { height: body.height } : {}),
				...(body.altText !== undefined ? { altText: body.altText } : {}),
				updatedAt: new Date(),
			})
			.where(eq(mediaAssets.id, id))
			.returning();

		if (!updated) throw new NotFoundException(`Media asset '${id}' not found`);

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "unknown",
			action: "media.upload.completed",
			targetType: "media_asset",
			targetId: id,
			requestId:
				(req as Request & { requestId?: string }).requestId ?? "unknown",
			result: "success",
		});

		return { asset: updated };
	}

	@Post(":id/archive")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminArchiveMediaAsset",
		summary:
			"Safely archive an unreferenced media asset (never deletes originals or referenced media)",
	})
	async archiveAsset(
		@Param("id") id: string,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [existing] = await db
			.select()
			.from(mediaAssets)
			.where(eq(mediaAssets.id, id));
		if (!existing) throw new NotFoundException(`Media asset '${id}' not found`);

		if (existing.isReferenced) {
			throw new ConflictException(
				"Referenced media assets cannot be archived while still linked to published content.",
			);
		}

		const [archived] = await db
			.update(mediaAssets)
			.set({ status: "archived", updatedAt: new Date() })
			.where(eq(mediaAssets.id, id))
			.returning();

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "unknown",
			action: "media.asset.archived",
			targetType: "media_asset",
			targetId: id,
			requestId:
				(req as Request & { requestId?: string }).requestId ?? "unknown",
			result: "success",
		});

		return { asset: archived };
	}
}
