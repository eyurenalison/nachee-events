import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeonHttp } from "drizzle-orm/neon-http";
import { migrate as migrateNeonHttp } from "drizzle-orm/neon-http/migrator";
import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { migrate as migrateNodePg } from "drizzle-orm/node-postgres/migrator";
import { Pool as PgPool } from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, "../drizzle");
const rootEnvPath = path.resolve(__dirname, "../../../.env");

function loadRootEnvIfPresent() {
	if (!fs.existsSync(rootEnvPath)) return;
	const lines = fs.readFileSync(rootEnvPath, "utf8").split(/\r?\n/);
	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		const eqIdx = trimmed.indexOf("=");
		if (eqIdx === -1) continue;
		const key = trimmed.slice(0, eqIdx).trim();
		let val = trimmed.slice(eqIdx + 1).trim();
		if (
			(val.startsWith('"') && val.endsWith('"')) ||
			(val.startsWith("'") && val.endsWith("'"))
		) {
			val = val.slice(1, -1);
		}
		if (!(key in process.env)) {
			process.env[key] = val;
		}
	}
}

async function main() {
	loadRootEnvIfPresent();

	const url = process.env.DATABASE_URL;
	if (!url) {
		throw new Error("DATABASE_URL is not set in environment or root .env");
	}
	const driver =
		process.env.DATABASE_DRIVER === "neon" || url.includes("neon.tech")
			? "neon"
			: "local";
	const safeHost = new URL(url).host;

	console.log(
		`Running Drizzle migrations -> driver=${driver}, host=${safeHost}`,
	);

	if (driver === "neon") {
		const sql = neon(url);
		const db = drizzleNeonHttp(sql);
		await migrateNeonHttp(db, { migrationsFolder });
		const tables = await sql.query(
			"SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = $1",
			["public"],
		);
		const migrations = await sql.query(
			"SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations",
		);
		console.log(
			`Done! Neon now has ${tables[0]?.count ?? 0} tables and ${migrations[0]?.count ?? 0} applied migrations.`,
		);
		return;
	}

	const pool = new PgPool({ connectionString: url, max: 1 });
	try {
		const db = drizzleNodePg(pool);
		await migrateNodePg(db, { migrationsFolder });
		const t = await pool.query(
			"SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = $1",
			["public"],
		);
		const m = await pool.query(
			"SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations",
		);
		console.log(
			`Done! Local Postgres now has ${t.rows[0]?.count ?? 0} tables and ${m.rows[0]?.count ?? 0} applied migrations.`,
		);
	} finally {
		await pool.end();
	}
}

main()
	.then(() => process.exit(0))
	.catch((err) => {
		console.error("Migration failed:", err);
		process.exit(1);
	});
