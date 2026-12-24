import fs from "node:fs";
import path from "node:path";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { buildOpenApiConfig } from "./openapi.config.js";

/**
 * Exports OpenAPI JSON cleanly without opening database connections or starting background jobs.
 * Writes tracked contract to packages/api-client/openapi.json and mirrors to docs/api/openapi.json.
 */
async function exportOpenApi() {
	const app = await NestFactory.create(AppModule, { logger: false });
	app.setGlobalPrefix("v1");

	const document = SwaggerModule.createDocument(app, buildOpenApiConfig());
	const json = `${JSON.stringify(document, null, 2)}\n`;

	const repoRoot = path.resolve(import.meta.dirname, "../../..");
	const targets = [
		path.join(repoRoot, "packages/api-client/openapi.json"),
		path.join(repoRoot, "docs/api/openapi.json"),
	];

	for (const target of targets) {
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, json, "utf8");
	}

	await app.close();
	console.log(
		"Exported OpenAPI spec to packages/api-client/openapi.json and docs/api/openapi.json",
	);
}

await exportOpenApi();
