import { Module } from "@nestjs/common";
import { MeController } from "./auth.controller.js";
import { AuthGuard, PermissionsGuard } from "./auth.guards.js";
import { LearningSessionService } from "./learning-session.service.js";
import { StaffInviteController } from "./staff-invite.controller.js";

@Module({
	controllers: [MeController, StaffInviteController],
	providers: [AuthGuard, PermissionsGuard, LearningSessionService],
	exports: [AuthGuard, PermissionsGuard, LearningSessionService],
})
export class AuthModule {}
