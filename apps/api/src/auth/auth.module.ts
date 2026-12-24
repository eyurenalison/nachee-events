import { Module } from "@nestjs/common";
import { MeController } from "./auth.controller.js";
import { AuthGuard, PermissionsGuard } from "./auth.guards.js";
import { LearningSessionService } from "./learning-session.service.js";

@Module({
	controllers: [MeController],
	providers: [AuthGuard, PermissionsGuard, LearningSessionService],
	exports: [AuthGuard, PermissionsGuard, LearningSessionService],
})
export class AuthModule {}
