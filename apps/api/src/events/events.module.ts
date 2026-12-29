import { Module } from "@nestjs/common";
import { PaymentsModule } from "../payments/payments.module.js";
import { EventsController } from "./events.controller.js";

@Module({
	imports: [PaymentsModule],
	controllers: [EventsController],
})
export class EventsModule {}
