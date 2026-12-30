import crypto from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	completeMediaUploadSchema,
	type InitMediaUploadInput,
	type InitMultipartUploadInput,
	initMediaUploadSchema,
	initMultipartUploadSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	desc,
	eq,
	mediaAssets,
	mediaProcessingJobs,
	ne,
	sql,
} from "@nachee/database";
import {
	BadRequestException,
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
import { z } from "zod";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import {
	type LogicalR2Bucket,
	MULTIPART_CHUNK_SIZE_BYTES,
	R2S3Service,
} from "./r2-s3.service.js";

/**
 * R2 Standard Free-Only MVP shared allowance: 10 GB-month across all buckets (§19.4, ARC-18).
 */
export const R2_FREE_CAP_BYTES = 10 * 1024 * 1024 * 1024; // 10 GiB

const signMultipartPartSchema = z.object({
	uploadId: z.string().min(1),
	partNumber: z.number().int().min(1).max(10_000),
});

const completeMultipartSchema = z.object({
	uploadId: z.string().min(1),
	parts: z
		.array(
			z.object({
				partNumber: z.number().int().min(1).max(10_000),
				eTag: z.string().min(1),
			}),
		)
		.min(1),
	altText: z.string().max(300).optional(),
	width: z.number().int().positive().optional(),
	height: z.number().int().positive().optional(),
});

const abortMultipartSchema = z.object({
	uploadId: z.string().min(1),
});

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
		remainingBytes: Math.max(0, R2_FREE_CAP_BYTES - usedBytes),
		alertLevel,
		uploadsAllowed: projectedBytes <= R2_FREE_CAP_BYTES,
	};
}

@ApiTags("Admin Media & R2 Quota")
@ApiCookieAuth()
@Controller("admin/media")
@UseGuards(AuthGuard, PermissionsGuard)
@RequireAdminMfa()
export class MediaController {
	constructor(private readonly r2: R2S3Service) {}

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

	private resolveLogicalBucket(raw: string): LogicalR2Bucket {
		if (raw === "private" || raw === "private_source") {
			return "private_source";
		}
		if (raw === "private_stream") {
			return "private_stream";
		}
		return "public";
	}

	@Get("quota")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminGetR2Quota",
		summary:
			"Get current R2 storage usage against the 10 GB-month free-tier cap",
		description:
			"Returns live aggregated storage bytes, percentage used, 70%/85% warning states, and whether new uploads are permitted.",
	})
	async getQuota() {
		const usedBytes = await this.getUsedBytes();
		return {
			...evaluateR2Quota(usedBytes, 0),
			r2LiveConfigured: this.r2.isConfigured(),
		};
	}

	@Get()
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListMediaAssets",
		summary: "List media assets with usage references and quota summary",
	})
	async listAssets() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(mediaAssets)
			.orderBy(desc(mediaAssets.createdAt));
		const usedBytes = await this.getUsedBytes();
		return {
			items,
			quota: evaluateR2Quota(usedBytes, 0),
			r2LiveConfigured: this.r2.isConfigured(),
		};
	}

	@Post("uploads/init")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminInitMediaUpload",
		summary:
			"Initialize a direct-to-R2 single-PUT upload (images & small files) with 10 GB cap enforcement",
		description:
			"Validates file size, MIME type, and shared R2 10 GB-month cap before returning a direct-to-R2 presigned PUT URL.",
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
		const logicalBucket = this.resolveLogicalBucket(body.bucket);
		const storageKey = `${logicalBucket}/${new Date().getUTCFullYear()}/${crypto.randomUUID()}-${safeName}`;
		const env = parseServerEnv();
		const publicOrigin = (
			process.env.R2_PUBLIC_BASE_URL ?? env.PUBLIC_WEB_URL
		).replace(/\/+$/, "");
		const publicUrl =
			logicalBucket === "public" ? `${publicOrigin}/${storageKey}` : null;

		const db = this.getDb();
		const [asset] = await db
			.insert(mediaAssets)
			.values({
				storageKey,
				bucket: logicalBucket,
				publicUrl,
				fileName: body.fileName,
				mimeType: body.mimeType,
				sizeBytes: body.sizeBytes,
				altText: body.altText,
				status: "pending",
				uploadedByUserId: req.principal?.userId ?? null,
			})
			.returning();

		const signed = await this.r2.signSinglePut({
			logicalBucket,
			storageKey,
			contentType: body.mimeType,
			expiresInSeconds: 900,
		});

		return {
			asset,
			upload: {
				method: "PUT",
				storageKey,
				presignedUrl: signed.presignedUrl,
				mode: signed.mode,
				expiresInSeconds: 900,
			},
			quota,
		};
	}

	// ---------------- Resumable Chunked S3 Multipart Upload for Large Videos ----------------

	@Post("multipart/init")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminInitMultipartUpload",
		summary:
			"Initialize a resumable 8 MiB chunked S3 multipart upload directly to Cloudflare R2",
		description:
			"Validates the 10 GiB R2 quota cap, creates a pending media asset, and starts an R2 multipart upload session so large course videos can pause, resume, and auto-retry across network drops.",
	})
	async initMultipartUpload(
		@Body(new ZodValidationPipe(initMultipartUploadSchema))
		body: InitMultipartUploadInput,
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
		const logicalBucket = this.resolveLogicalBucket(body.bucket);
		const storageKey = `${logicalBucket}/${new Date().getUTCFullYear()}/${crypto.randomUUID()}-${safeName}`;
		const env = parseServerEnv();
		const publicOrigin = (
			process.env.R2_PUBLIC_BASE_URL ?? env.PUBLIC_WEB_URL
		).replace(/\/+$/, "");
		const publicUrl =
			logicalBucket === "public" ? `${publicOrigin}/${storageKey}` : null;

		const { uploadId, mode } = await this.r2.createMultipartUpload({
			logicalBucket,
			storageKey,
			contentType: body.mimeType,
		});

		const db = this.getDb();
		const [asset] = await db
			.insert(mediaAssets)
			.values({
				storageKey,
				bucket: logicalBucket,
				publicUrl,
				fileName: body.fileName,
				mimeType: body.mimeType,
				sizeBytes: body.sizeBytes,
				altText: body.altText,
				status: "uploading",
				uploadedByUserId: req.principal?.userId ?? null,
			})
			.returning();

		const totalParts = Math.max(
			1,
			Math.ceil(body.sizeBytes / MULTIPART_CHUNK_SIZE_BYTES),
		);

		return {
			asset,
			multipart: {
				uploadId,
				storageKey,
				partSizeBytes: MULTIPART_CHUNK_SIZE_BYTES,
				totalParts,
				mode,
			},
			quota,
		};
	}

	@Post("multipart/:id/sign-part")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminSignMultipartPart",
		summary: "Sign a presigned R2 UploadPart URL for a single 8 MiB chunk",
	})
	async signMultipartPart(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(signMultipartPartSchema))
		body: z.infer<typeof signMultipartPartSchema>,
	) {
		const db = this.getDb();
		const [asset] = await db
			.select()
			.from(mediaAssets)
			.where(eq(mediaAssets.id, id));
		if (!asset) {
			throw new NotFoundException(`Media asset '${id}' not found`);
		}
		if (asset.status === "archived") {
			throw new BadRequestException("Cannot upload parts to an archived asset");
		}

		const signed = await this.r2.signUploadPart({
			logicalBucket: this.resolveLogicalBucket(asset.bucket),
			storageKey: asset.storageKey,
			uploadId: body.uploadId,
			partNumber: body.partNumber,
			expiresInSeconds: 900,
		});

		return {
			partNumber: body.partNumber,
			presignedUrl: signed.presignedUrl,
			mode: signed.mode,
			expiresInSeconds: 900,
		};
	}

	@Post("multipart/:id/complete")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminCompleteMultipartUpload",
		summary:
			"Finalize a chunked R2 multipart upload and automatically enqueue FFprobe/720p HLS transcoding for videos",
	})
	async completeMultipartUpload(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(completeMultipartSchema))
		body: z.infer<typeof completeMultipartSchema>,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [asset] = await db
			.select()
			.from(mediaAssets)
			.where(eq(mediaAssets.id, id));
		if (!asset) {
			throw new NotFoundException(`Media asset '${id}' not found`);
		}

		const completed = await this.r2.completeMultipartUpload({
			logicalBucket: this.resolveLogicalBucket(asset.bucket),
			storageKey: asset.storageKey,
			uploadId: body.uploadId,
			parts: body.parts,
		});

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

		// Automatically enqueue an FFprobe + 720p HLS transcode job for uploaded videos
		let processingJob: typeof mediaProcessingJobs.$inferSelect | null = null;
		let transcoderDispatched = false;
		if (asset.mimeType.startsWith("video/")) {
			const [job] = await db
				.insert(mediaProcessingJobs)
				.values({
					mediaAssetId: asset.id,
					jobType: "transcode_720p",
					status: "queued",
					probeSummaryJson: {
						stage: "queued",
						progressPercent: 10,
						fileName: asset.fileName,
						sizeBytes: asset.sizeBytes,
						targetProfile: "720p_mvp",
					},
				})
				.returning();
			processingJob = job ?? null;

			// Dispatch GitHub Actions On-Demand Transcoder if configured ($0 unlimited on public repos)
			const ghToken = process.env.GITHUB_TRANSCODE_TOKEN ?? "";
			const ghRepo = process.env.GITHUB_REPO ?? "";
			if (processingJob && ghToken && ghRepo && !ghToken.includes("replace")) {
				try {
					const dispatchRes = await fetch(
						`https://api.github.com/repos/${ghRepo}/dispatches`,
						{
							method: "POST",
							headers: {
								Authorization: `Bearer ${ghToken}`,
								Accept: "application/vnd.github+json",
								"X-GitHub-Api-Version": "2022-11-28",
								"Content-Type": "application/json",
							},
							body: JSON.stringify({
								event_type: "transcode-video",
								client_payload: {
									jobId: processingJob.id,
									assetId: asset.id,
									storageKey: asset.storageKey,
									fileName: asset.fileName,
								},
							}),
						},
					);
					transcoderDispatched = dispatchRes.ok;
				} catch {
					transcoderDispatched = false;
				}
			}
		}

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "unknown",
			action: "media.multipart.completed",
			targetType: "media_asset",
			targetId: id,
			requestId:
				(req as Request & { requestId?: string }).requestId ?? "unknown",
			result: "success",
			redactedChanges: {
				partsCount: body.parts.length,
				mode: completed.mode,
				transcodeJobId: processingJob?.id ?? null,
				transcoderDispatched,
			},
		});

		return {
			asset: updated,
			processingJob,
			transcoderDispatched,
			mode: completed.mode,
		};
	}

	@Post("multipart/:id/abort")
	@RequirePermissions("media.write")
	@ApiOperation({
		operationId: "adminAbortMultipartUpload",
		summary:
			"Abort an in-progress multipart upload on Cloudflare R2 to immediately free incomplete storage parts",
	})
	async abortMultipartUpload(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(abortMultipartSchema))
		body: z.infer<typeof abortMultipartSchema>,
	) {
		const db = this.getDb();
		const [asset] = await db
			.select()
			.from(mediaAssets)
			.where(eq(mediaAssets.id, id));
		if (!asset) {
			throw new NotFoundException(`Media asset '${id}' not found`);
		}

		await this.r2.abortMultipartUpload({
			logicalBucket: this.resolveLogicalBucket(asset.bucket),
			storageKey: asset.storageKey,
			uploadId: body.uploadId,
		});

		await db
			.update(mediaAssets)
			.set({ status: "archived", updatedAt: new Date() })
			.where(eq(mediaAssets.id, id));

		return { aborted: true, assetId: id };
	}

	@Get("jobs")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListMediaJobs",
		summary:
			"List on-demand FFprobe and 720p HLS video processing jobs with asset metadata",
	})
	async listMediaJobs() {
		const db = this.getDb();
		const rows = await db
			.select({
				id: mediaProcessingJobs.id,
				mediaAssetId: mediaProcessingJobs.mediaAssetId,
				jobType: mediaProcessingJobs.jobType,
				status: mediaProcessingJobs.status,
				cloudRunExecutionId: mediaProcessingJobs.cloudRunExecutionId,
				probeSummaryJson: mediaProcessingJobs.probeSummaryJson,
				errorMessage: mediaProcessingJobs.errorMessage,
				createdAt: mediaProcessingJobs.createdAt,
				completedAt: mediaProcessingJobs.completedAt,
				fileName: mediaAssets.fileName,
				mimeType: mediaAssets.mimeType,
				sizeBytes: mediaAssets.sizeBytes,
				bucket: mediaAssets.bucket,
			})
			.from(mediaProcessingJobs)
			.leftJoin(
				mediaAssets,
				eq(mediaProcessingJobs.mediaAssetId, mediaAssets.id),
			)
			.orderBy(desc(mediaProcessingJobs.createdAt))
			.limit(50);

		const transcoderBackend =
			process.env.GITHUB_REPO && process.env.GITHUB_TRANSCODE_TOKEN
				? "github_actions"
				: process.env.GCP_PROJECT_ID
					? "cloud_run"
					: "sandbox";

		const items = rows.map((row) => {
			const progressPercent =
				row.status === "ready"
					? 100
					: row.status === "failed" || row.status === "quarantined"
						? 0
						: row.status === "processing"
							? Number(
									(row.probeSummaryJson as { progressPercent?: number } | null)
										?.progressPercent ?? 62,
								)
							: 15;
			return {
				...row,
				progressPercent,
			};
		});

		return {
			items,
			transcoderBackend,
		};
	}

	@Get("jobs/:jobId/status")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminGetMediaJobStatus",
		summary:
			"Inspect the live FFprobe & 720p HLS transcoding status of a single video job",
	})
	async getMediaJobStatus(@Param("jobId") jobId: string) {
		const db = this.getDb();
		const [job] = await db
			.select()
			.from(mediaProcessingJobs)
			.where(eq(mediaProcessingJobs.id, jobId));
		if (!job) {
			throw new NotFoundException(`Media processing job '${jobId}' not found`);
		}

		const progressPercent =
			job.status === "ready"
				? 100
				: job.status === "failed" || job.status === "quarantined"
					? 0
					: job.status === "processing"
						? Number(
								(job.probeSummaryJson as { progressPercent?: number })
									?.progressPercent ?? 62,
							)
						: 15;

		return {
			job,
			progressPercent,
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
