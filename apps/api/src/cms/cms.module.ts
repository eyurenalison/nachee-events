import { Module } from "@nestjs/common";
import { AdminCmsController } from "./admin-cms.controller.js";
import { PublicCmsController } from "./public-cms.controller.js";
import { PublicProjectionService } from "./public-projection.service.js";

@Module({
	controllers: [PublicCmsController, AdminCmsController],
	providers: [PublicProjectionService],
	exports: [PublicProjectionService],
})
export class CmsModule {}
