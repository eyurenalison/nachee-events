import { type JobsOptions, Queue, Worker } from "bullmq";
import IORedis from "ioredis";

export const QUEUE_NAMES = {
	/** Consolidated single-queue mode for Upstash Free ($0/mo, keeps idle commands < 170k/mo). */
	CONSOLIDATED: "nachee-jobs",
	FINANCIAL_OBLIGATIONS: "financial-obligations",
	EMAILS: "emails",
	PUBLIC_PROJECTIONS: "public-projections",
} as const;

export const DEFAULT_JOB_OPTIONS: JobsOptions = {
	attempts: 5,
	backoff: {
		type: "exponential",
		delay: 2_000,
	},
	removeOnComplete: { count: 200, age: 24 * 3600 },
	removeOnFail: { count: 500, age: 7 * 24 * 3600 },
};

export interface DurableJobEnvelope {
	idempotencyKey: string;
	eventType: string;
	payload: Record<string, unknown>;
}

/**
 * Creates a TLS-capable Redis connection configured for BullMQ without aggressive polling.
 * Uses maxRetriesPerRequest: null as required by BullMQ.
 */
export function createWorkerRedisConnection(
	redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379",
) {
	return new IORedis(redisUrl, {
		maxRetriesPerRequest: null,
		enableReadyCheck: false,
		lazyConnect: true,
	});
}

/**
 * Enqueues a financial or email obligation with a deterministic stable jobId
 * so retries and crash recovery never produce duplicate jobs (P05-T03, GATE-09).
 */
export async function enqueueStableJob(params: {
	queue: Queue;
	jobName: string;
	envelope: DurableJobEnvelope;
}) {
	return params.queue.add(params.jobName, params.envelope, {
		...DEFAULT_JOB_OPTIONS,
		jobId: params.envelope.idempotencyKey,
	});
}

/**
 * Lightweight bounded-concurrency BullMQ consumer factory (P05-T03).
 * Can be co-located with API initially or started standalone in apps/worker.
 */
export function createBoundedWorker(params: {
	queueName: string;
	redisUrl?: string;
	concurrency?: number;
	processor: (envelope: DurableJobEnvelope) => Promise<void>;
}) {
	const connection = createWorkerRedisConnection(params.redisUrl);
	return new Worker<DurableJobEnvelope>(
		params.queueName,
		async (job) => {
			await params.processor(job.data);
		},
		{
			connection,
			concurrency: params.concurrency ?? 2,
			// 60s drainDelay + 5m stalledInterval keeps a single worker queue well under
			// Upstash Free's 500k commands/month cap (~86k–170k/mo idle).
			drainDelay: 60_000,
			stalledInterval: 300_000,
		},
	);
}

export function createQueueHandle(queueName: string, redisUrl?: string) {
	const connection = createWorkerRedisConnection(redisUrl);
	return new Queue<DurableJobEnvelope>(queueName, {
		connection,
		defaultJobOptions: DEFAULT_JOB_OPTIONS,
	});
}
