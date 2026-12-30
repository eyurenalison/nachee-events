import crypto from "node:crypto";
import {
	AbortMultipartUploadCommand,
	CompleteMultipartUploadCommand,
	CreateMultipartUploadCommand,
	PutObjectCommand,
	S3Client,
	UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Injectable } from "@nestjs/common";

export type LogicalR2Bucket = "public" | "private_source" | "private_stream";

export const MULTIPART_CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8 MiB per chunk (S3/R2 minimum is 5 MiB)

/**
 * Cloudflare R2 S3-compatible presigner & multipart upload coordinator (P07, P10).
 *
 * - Direct browser-to-R2 uploads: media bytes NEVER pass through Render's 512 MB API RAM.
 * - Supports resumable chunked uploads (CreateMultipartUpload -> UploadPart -> Complete/Abort).
 * - Automatically falls back to deterministic local sandbox mode if R2 keys are placeholders.
 */
@Injectable()
export class R2S3Service {
	private client: S3Client | null = null;

	isConfigured(): boolean {
		const accountId = process.env.R2_ACCOUNT_ID ?? "";
		const accessKeyId = process.env.R2_ACCESS_KEY_ID ?? "";
		const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY ?? "";
		return Boolean(
			accountId &&
				accessKeyId &&
				secretAccessKey &&
				!accountId.includes("replace") &&
				!accessKeyId.includes("replace") &&
				!secretAccessKey.includes("replace"),
		);
	}

	resolveBucketName(logicalBucket: LogicalR2Bucket): string {
		if (logicalBucket === "private_source") {
			return process.env.R2_PRIVATE_SOURCE_BUCKET ?? "nachee-source";
		}
		if (logicalBucket === "private_stream") {
			return process.env.R2_PRIVATE_STREAM_BUCKET ?? "nachee-stream";
		}
		return process.env.R2_PUBLIC_BUCKET ?? "nachee-public";
	}

	private getClient(): S3Client {
		if (!this.client) {
			const accountId = process.env.R2_ACCOUNT_ID ?? "";
			this.client = new S3Client({
				region: "auto",
				endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
				forcePathStyle: true,
				credentials: {
					accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
					secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
				},
			});
		}
		return this.client;
	}

	async signSinglePut(params: {
		logicalBucket: LogicalR2Bucket;
		storageKey: string;
		contentType: string;
		expiresInSeconds?: number;
	}): Promise<{ presignedUrl: string; mode: "r2_live" | "local_sandbox" }> {
		const expiresIn = params.expiresInSeconds ?? 900;
		if (!this.isConfigured()) {
			const origin = process.env.R2_PUBLIC_BASE_URL ?? "http://localhost:3000";
			return {
				presignedUrl: `${origin.replace(/\/+$/, "")}/r2-upload-stub/${params.storageKey}`,
				mode: "local_sandbox",
			};
		}

		const bucket = this.resolveBucketName(params.logicalBucket);
		const command = new PutObjectCommand({
			Bucket: bucket,
			Key: params.storageKey,
			ContentType: params.contentType,
		});
		const presignedUrl = await getSignedUrl(this.getClient(), command, {
			expiresIn,
		});
		return { presignedUrl, mode: "r2_live" };
	}

	async createMultipartUpload(params: {
		logicalBucket: LogicalR2Bucket;
		storageKey: string;
		contentType: string;
	}): Promise<{ uploadId: string; mode: "r2_live" | "local_sandbox" }> {
		if (!this.isConfigured()) {
			return {
				uploadId: `sbx_mp_${crypto.randomUUID()}`,
				mode: "local_sandbox",
			};
		}

		const bucket = this.resolveBucketName(params.logicalBucket);
		const res = await this.getClient().send(
			new CreateMultipartUploadCommand({
				Bucket: bucket,
				Key: params.storageKey,
				ContentType: params.contentType,
			}),
		);
		if (!res.UploadId) {
			throw new Error("Cloudflare R2 did not return an UploadId");
		}
		return { uploadId: res.UploadId, mode: "r2_live" };
	}

	async signUploadPart(params: {
		logicalBucket: LogicalR2Bucket;
		storageKey: string;
		uploadId: string;
		partNumber: number;
		expiresInSeconds?: number;
	}): Promise<{ presignedUrl: string; mode: "r2_live" | "local_sandbox" }> {
		const expiresIn = params.expiresInSeconds ?? 900;
		if (!this.isConfigured() || params.uploadId.startsWith("sbx_mp_")) {
			return {
				presignedUrl: `sandbox://r2-part/${params.uploadId}/${params.partNumber}`,
				mode: "local_sandbox",
			};
		}

		const bucket = this.resolveBucketName(params.logicalBucket);
		const command = new UploadPartCommand({
			Bucket: bucket,
			Key: params.storageKey,
			UploadId: params.uploadId,
			PartNumber: params.partNumber,
		});
		const presignedUrl = await getSignedUrl(this.getClient(), command, {
			expiresIn,
		});
		return { presignedUrl, mode: "r2_live" };
	}

	async completeMultipartUpload(params: {
		logicalBucket: LogicalR2Bucket;
		storageKey: string;
		uploadId: string;
		parts: Array<{ partNumber: number; eTag: string }>;
	}): Promise<{ mode: "r2_live" | "local_sandbox" }> {
		if (!this.isConfigured() || params.uploadId.startsWith("sbx_mp_")) {
			return { mode: "local_sandbox" };
		}

		const bucket = this.resolveBucketName(params.logicalBucket);
		const sortedParts = [...params.parts]
			.sort((a, b) => a.partNumber - b.partNumber)
			.map((p) => ({
				PartNumber: p.partNumber,
				ETag: p.eTag.startsWith('"') ? p.eTag : `"${p.eTag}"`,
			}));

		await this.getClient().send(
			new CompleteMultipartUploadCommand({
				Bucket: bucket,
				Key: params.storageKey,
				UploadId: params.uploadId,
				MultipartUpload: { Parts: sortedParts },
			}),
		);
		return { mode: "r2_live" };
	}

	async abortMultipartUpload(params: {
		logicalBucket: LogicalR2Bucket;
		storageKey: string;
		uploadId: string;
	}): Promise<{ mode: "r2_live" | "local_sandbox" }> {
		if (!this.isConfigured() || params.uploadId.startsWith("sbx_mp_")) {
			return { mode: "local_sandbox" };
		}

		const bucket = this.resolveBucketName(params.logicalBucket);
		await this.getClient().send(
			new AbortMultipartUploadCommand({
				Bucket: bucket,
				Key: params.storageKey,
				UploadId: params.uploadId,
			}),
		);
		return { mode: "r2_live" };
	}
}
