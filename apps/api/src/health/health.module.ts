import { Module } from "@nestjs/common";
import { CronController } from "./cron.controller.js";
import { HealthController } from "./health.controller.js";

@Module({
	controllers: [HealthController, CronController],
})
export class HealthModule {}
