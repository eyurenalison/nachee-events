import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { AdminIdentityController } from "./admin-identity.controller.js";

@Module({
	imports: [AuthModule],
	controllers: [AdminIdentityController],
})
export class AdminIdentityModule {}
