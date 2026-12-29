import { parseServerEnv } from "@nachee/config";
import {
	Controller,
	Get,
	Header,
	Headers,
	HttpStatus,
	NotFoundException,
	Param,
	Res,
} from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { PublicProjectionService } from "./public-projection.service.js";

@ApiTags("Public CMS & Projections")
@Controller("public")
export class PublicCmsController {
	constructor(private readonly projections: PublicProjectionService) {}

	private sendWithEtag(
		res: Response,
		ifNoneMatch: string | undefined,
		projection: Awaited<ReturnType<PublicProjectionService["getProjection"]>>,
		notFoundMessage: string,
	) {
		if (!projection) {
			throw new NotFoundException(notFoundMessage);
		}
		res.setHeader("ETag", projection.etag);
		res.setHeader(
			"Cache-Control",
			"public, max-age=60, stale-while-revalidate=300",
		);
		if (ifNoneMatch && ifNoneMatch === projection.etag) {
			return res.status(HttpStatus.NOT_MODIFIED).send();
		}
		return res.status(HttpStatus.OK).json(projection);
	}

	@Get("bootstrap")
	@ApiOperation({
		operationId: "getPublicBootstrap",
		summary:
			"Read published site settings, 15 event categories, featured works, and FAQs",
		description:
			"Serves the versioned public bootstrap projection with strong ETag validation. Never returns drafts or private records.",
	})
	@ApiResponse({ status: 200, description: "Published bootstrap projection" })
	@ApiResponse({ status: 304, description: "Not modified (ETag match)" })
	async getBootstrap(
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection("bootstrap");
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			"Bootstrap projection unavailable",
		);
	}

	@Get("pages/:slug")
	@ApiOperation({
		operationId: "getPublicPageBySlug",
		summary: "Read a published CMS page and its ordered section blocks",
		description:
			"Returns only published page revisions with ETag support. Drafts and archived pages return 404.",
	})
	async getPage(
		@Param("slug") slug: string,
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection(`page:${slug}`);
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			`Published page '${slug}' not found`,
		);
	}

	@Get("services")
	@ApiOperation({
		operationId: "getPublicServices",
		summary: "Read all 15 published event service categories and offerings",
	})
	async getServices(
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection("services");
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			"Services projection unavailable",
		);
	}

	@Get("works")
	@ApiOperation({
		operationId: "getPublicWorks",
		summary: "Read published portfolio works with category tags and media",
	})
	async getWorks(
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection("works");
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			"Works projection unavailable",
		);
	}

	@Get("gallery")
	@ApiOperation({
		operationId: "getPublicGallery",
		summary:
			"Read published pure visual photo & video gallery derived from Works",
	})
	async getGallery(
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection("gallery");
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			"Gallery projection unavailable",
		);
	}

	@Get("faqs")
	@ApiOperation({
		operationId: "getPublicFaqs",
		summary: "Read published frequently asked questions",
	})
	async getFaqs(
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection("faqs");
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			"FAQs projection unavailable",
		);
	}

	@Get("legal/:slug")
	@ApiOperation({
		operationId: "getPublicLegalDocument",
		summary: "Read a published versioned legal policy",
	})
	async getLegal(
		@Param("slug") slug: string,
		@Headers("if-none-match") ifNoneMatch: string | undefined,
		@Res() res: Response,
	) {
		const projection = await this.projections.getProjection(`legal:${slug}`);
		return this.sendWithEtag(
			res,
			ifNoneMatch,
			projection,
			`Legal document '${slug}' not found`,
		);
	}

	@Get("sitemap.xml")
	@Header("Content-Type", "application/xml; charset=utf-8")
	@ApiOperation({
		operationId: "getPublicSitemapXml",
		summary:
			"Generate XML sitemap from published pages, 15 categories, and works",
	})
	async getSitemap() {
		const env = parseServerEnv();
		return this.projections.buildSitemapXml(env.PUBLIC_WEB_URL);
	}
}
