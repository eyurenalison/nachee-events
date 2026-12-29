import net from "node:net";
import { parseAllowedOrigins, parseServerEnv } from "@nachee/config";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule } from "@nestjs/swagger";
import { toNodeHandler } from "better-auth/node";
import helmet from "helmet";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module.js";
import { createBetterAuthInstance } from "./auth/better-auth.config.js";
import { buildOpenApiConfig } from "./openapi.config.js";

function isPortAvailable(port: number, host: string): Promise<boolean> {
	return new Promise((resolve) => {
		const tester = net.createServer();
		tester.once("error", () => resolve(false));
		tester.once("listening", () => {
			tester.close(() => resolve(true));
		});
		tester.listen(port, host);
	});
}

async function resolvePort(
	preferredPort: number,
	host: string,
	allowFallback: boolean,
): Promise<number> {
	if (!allowFallback) {
		return preferredPort;
	}
	for (let offset = 0; offset < 20; offset++) {
		const candidate = preferredPort + offset;
		if (await isPortAvailable(candidate, host)) {
			return candidate;
		}
	}
	return preferredPort;
}

async function bootstrap() {
	const env = parseServerEnv();
	const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);

	const app = await NestFactory.create(AppModule, {
		bufferLogs: true,
		rawBody: true,
	});

	app.useLogger(app.get(Logger));
	app.enableShutdownHooks();

	app.use(
		helmet({
			contentSecurityPolicy: false,
		}),
	);

	app.enableCors({
		origin: allowedOrigins,
		credentials: true,
		methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
		allowedHeaders: [
			"Content-Type",
			"Authorization",
			"Idempotency-Key",
			"X-Request-Id",
		],
	});

	app.setGlobalPrefix("v1");

	const auth = createBetterAuthInstance(env);
	const expressApp = app.getHttpAdapter().getInstance();
	expressApp.all("/v1/auth/*splat", toNodeHandler(auth));

	if (env.NODE_ENV !== "production") {
		const document = SwaggerModule.createDocument(app, buildOpenApiConfig());
		SwaggerModule.setup("v1/docs", app, document);
		SwaggerModule.setup("docs", app, document);
	}

	const logger = app.get(Logger);
	const port = await resolvePort(
		env.PORT,
		"0.0.0.0",
		env.NODE_ENV !== "production",
	);

	await app.listen(port, "0.0.0.0");
	if (port !== env.PORT) {
		logger.warn(
			`Port ${env.PORT} is in use; Nachee API automatically bound to port ${port} (http://127.0.0.1:${port}/v1).`,
		);
	} else {
		logger.log(`Nachee API listening on http://127.0.0.1:${port}/v1`);
	}
}

await bootstrap();
