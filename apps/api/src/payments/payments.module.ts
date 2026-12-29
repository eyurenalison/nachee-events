import { Module } from "@nestjs/common";
import { PaymentStateMachineService } from "./payment-state-machine.service.js";
import { PaymentsController } from "./payments.controller.js";

@Module({
	controllers: [PaymentsController],
	providers: [PaymentStateMachineService],
	exports: [PaymentStateMachineService],
})
export class PaymentsModule {}
