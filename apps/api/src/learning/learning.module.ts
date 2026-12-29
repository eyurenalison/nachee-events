import { Module } from "@nestjs/common";
import { PaymentsModule } from "../payments/payments.module.js";
import { LearningController } from "./learning.controller.js";

@Module({
	imports: [PaymentsModule],
	controllers: [LearningController],
})
export class LearningModule {}
