import { Module } from "@nestjs/common";
import { TurnstileService } from "../common/turnstile.service.js";
import { EnquiriesController } from "./enquiries.controller.js";

@Module({
	controllers: [EnquiriesController],
	providers: [TurnstileService],
})
export class EnquiriesModule {}
