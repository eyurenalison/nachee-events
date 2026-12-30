/**
 * Bounded in-memory read-through TTL cache for public read-only catalog endpoints.
 *
 * Why this exists (ARC-15, NFR-09):
 * - Prevents 100-200 concurrent learners/visitors from hitting Neon PostgreSQL
 *   hundreds of times per second for identical public catalog data (categories,
 *   works, gallery, events, courses), protecting Neon Free 100 CU-hours/month
 *   and Render Starter 512 MB RAM.
 * - Strictly bounded to MAX_ENTRIES so memory usage stays under ~2 MB.
 * - Explicitly invalidated on admin publish/mutation actions.
 */
interface CacheEntry<T> {
	value: T;
	expiresAt: number;
}

const MAX_ENTRIES = 100;
const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export async function getOrLoadPublicCache<T>(
	key: string,
	ttlMs: number,
	loader: () => Promise<T>,
): Promise<T> {
	const now = Date.now();
	const cached = store.get(key);
	if (cached && cached.expiresAt > now) {
		return cached.value as T;
	}

	// Singleflight deduplication: concurrent misses share one DB query
	const existingFlight = inflight.get(key);
	if (existingFlight) {
		return (await existingFlight) as T;
	}

	const promise = loader()
		.then((value) => {
			if (store.size >= MAX_ENTRIES) {
				const oldestKey = store.keys().next().value;
				if (oldestKey) store.delete(oldestKey);
			}
			store.set(key, { value, expiresAt: Date.now() + ttlMs });
			return value;
		})
		.finally(() => {
			inflight.delete(key);
		});

	inflight.set(key, promise);
	return promise;
}

export function invalidatePublicCache(prefix?: string): number {
	if (!prefix) {
		const count = store.size;
		store.clear();
		return count;
	}
	let removed = 0;
	for (const key of store.keys()) {
		if (key.startsWith(prefix)) {
			store.delete(key);
			removed++;
		}
	}
	return removed;
}
