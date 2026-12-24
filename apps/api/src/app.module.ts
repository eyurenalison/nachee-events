import {
	type MiddlewareConsumer,
	Module,
	type NestModule,
} from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { LoggerModule } from "nestjs-pino";
import { AdminIdentityModule } from "./admin/admin-identity.module.js";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { AuthModule } from "./auth/auth.module.js";
import { ProblemDetailsFilter } from "./common/problem-details.filter.js";
import { RequestIdMiddleware } from "./common/request-id.middleware.js";
import { TurnstileService } from "./common/turnstile.service.js";
import { HealthModule } from "./health/health.module.js";

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: ["../../.env", ".env"],
		}),
		LoggerModule.forRoot({
			pinoHttp: {
				level: process.env.LOG_LEVEL ?? "info",
				redact: {
					paths: [
						"req.headers.authorization",
						"req.headers.cookie",
						"res.headers['set-cookie']",
						"*.password",
						"*.token",
						"*.secret",
						"*.presignedUrl",
					],
					censor: "[REDACTED]",
				},
			},
		}),
		ThrottlerModule.forRoot([
			{
				ttl: 60_000,
				limit: 120,
			},
		]),
		HealthModule,
		AuthModule,
		AdminIdentityModule,
	],
	controllers: [AppController],
	providers: [
		AppService,
		TurnstileService,
		{
			provide: APP_FILTER,
			useClass: ProblemDetailsFilter,
		},
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard,
		},
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer.apply(RequestIdMiddleware).forRoutes("{*path}");
	}
}
