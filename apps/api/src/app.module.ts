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
import { SessionAuthMiddleware } from "./auth/session-auth.middleware.js";
import { BookingsModule } from "./bookings/bookings.module.js";
import { CmsModule } from "./cms/cms.module.js";
import { ProblemDetailsFilter } from "./common/problem-details.filter.js";
import { RequestIdMiddleware } from "./common/request-id.middleware.js";
import { TurnstileService } from "./common/turnstile.service.js";
import { EnquiriesModule } from "./enquiries/enquiries.module.js";
import { EventsModule } from "./events/events.module.js";
import { HealthModule } from "./health/health.module.js";
import { LearningModule } from "./learning/learning.module.js";
import { MediaModule } from "./media/media.module.js";
import { NotificationsModule } from "./notifications/notifications.module.js";
import { PaymentsModule } from "./payments/payments.module.js";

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
				limit: Number(process.env.RATE_LIMIT_MAX ?? 120),
			},
		]),
		HealthModule,
		AuthModule,
		AdminIdentityModule,
		CmsModule,
		EnquiriesModule,
		MediaModule,
		BookingsModule,
		PaymentsModule,
		EventsModule,
		LearningModule,
		NotificationsModule,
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
		consumer
			.apply(RequestIdMiddleware, SessionAuthMiddleware)
			.forRoutes("{*path}");
	}
}
