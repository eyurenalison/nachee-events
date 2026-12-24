import { defineConfig } from "drizzle-kit";

export default defineConfig({
	schema: "./src/schema/index.ts",
	out: "./drizzle",
	dialect: "postgresql",
	dbCredentials: {
		url:
			process.env.DATABASE_URL ??
			"postgresql://nachee:nachee_dev_password@127.0.0.1:5433/nachee_events",
	},
	strict: true,
	verbose: true,
});
