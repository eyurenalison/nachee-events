import { Module } from "@nestjs/common";
import { MediaController } from "./media.controller.js";
import { R2S3Service } from "./r2-s3.service.js";

@Module({
	controllers: [MediaController],
	providers: [R2S3Service],
	exports: [R2S3Service],
})
export class MediaModule {}
