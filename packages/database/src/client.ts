import { Pool as NeonPool, neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeonHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleNeonServerless } from "drizzle-orm/neon-serverless";
import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { Client as PgClient, Pool as PgPool } from "pg";
import * as schema from "./schema/index.js";

export type DatabaseDriver = "local" | "neon";

export interface DatabaseConfig {
	url: string;
	driver: DatabaseDriver;
}

/**
 * Creates a non-polling database client:
 * - "neon": uses Neon HTTP for stateless single queries (zero idle connections; preserves scale-to-zero).
 * - "local": uses standard node-postgres Pool for local Docker / Testcontainers development.
 */
export function createQueryDb(config: DatabaseConfig) {
	if (config.driver === "neon") {
		const sql = neon(config.url);
		return drizzleNeonHttp(sql, { schema });
	}
	const pool = new PgPool({
		connectionString: config.url,
		max: 5,
		idleTimeoutMillis: 10_000,
	});
	return drizzleNodePg(pool, { schema });
}

export type QueryDb = ReturnType<typeof createQueryDb>;

/**
 * Runs an interactive atomic transaction using a bounded request-scoped connection
 * and closes it promptly upon completion (no persistent idle pool on Neon).
 */
export async function withScopedTransaction<T>(
	config: DatabaseConfig,
	fn: (tx: unknown) => Promise<T>,
): Promise<T> {
	if (config.driver === "neon") {
		const pool = new NeonPool({ connectionString: config.url, max: 1 });
		try {
			const db = drizzleNeonServerless(pool, { schema });
			return await db.transaction(async (tx) => fn(tx));
		} finally {
			await pool.end();
		}
	}

	const client = new PgClient({ connectionString: config.url });
	await client.connect();
	try {
		const db = drizzleNodePg(client, { schema });
		return await db.transaction(async (tx) => fn(tx));
	} finally {
		await client.end();
	}
}
