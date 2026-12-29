import { parseServerEnv } from "@nachee/config";
import {
	rollbackCmsPageSchema,
	type UpsertCmsPageInput,
	updateSiteSettingsSchema,
	upsertCmsPageSchema,
	upsertFaqSchema,
	upsertLegalDocSchema,
	upsertServiceCategorySchema,
	upsertWorkSchema,
} from "@nachee/contracts";
import {
	asc,
	auditLogs,
	cmsPageRevisions,
	cmsPages,
	createQueryDb,
	desc,
	eq,
	faqs,
	legalDocuments,
	serviceCategories,
	siteSettings,
	workCategoryLinks,
	works,
} from "@nachee/database";
import {
	Body,
	Controller,
	Get,
	NotFoundException,
	Param,
	Patch,
	Post,
	Put,
	Req,
	UseGuards,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import { PublicProjectionService } from "./public-projection.service.js";

@ApiTags("Admin CMS")
@ApiCookieAuth("nachee.session_token")
@UseGuards(AuthGuard, PermissionsGuard)
@RequireAdminMfa()
@Controller("admin/cms")
export class AdminCmsController {
	constructor(private readonly projections: PublicProjectionService) {}

	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	private async recordAudit(
		req: AuthenticatedRequest,
		action: string,
		targetType: string,
		targetId: string,
		metadata: Record<string, unknown> = {},
	) {
		const db = this.getDb();
		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "unknown",
			action,
			targetType,
			targetId,
			requestId:
				(req as Request & { requestId?: string }).requestId ?? "unknown",
			result: "success",
			redactedChanges: metadata,
		});
	}

	@Get("pages")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListCmsPages",
		summary: "List all CMS pages with draft and published status",
	})
	async listPages() {
		const db = this.getDb();
		const rows = await db.select().from(cmsPages).orderBy(asc(cmsPages.slug));
		return { pages: rows };
	}

	@Get("pages/:id")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminGetCmsPage",
		summary: "Get a CMS page draft, published state, and revision history",
	})
	async getPage(@Param("id") id: string) {
		const db = this.getDb();
		const [page] = await db.select().from(cmsPages).where(eq(cmsPages.id, id));
		if (!page) throw new NotFoundException(`CMS page '${id}' not found`);
		const revisions = await db
			.select()
			.from(cmsPageRevisions)
			.where(eq(cmsPageRevisions.pageId, id))
			.orderBy(desc(cmsPageRevisions.revisionNumber));
		return { page, revisions };
	}

	@Put("pages/:id")
	@RequirePermissions("cms.write")
	@ApiOperation({
		operationId: "adminSaveCmsPageDraft",
		summary:
			"Save CMS page draft sections and create a new immutable revision (does not affect live public projection until published)",
	})
	async saveDraft(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(upsertCmsPageSchema)) body: UpsertCmsPageInput,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [existing] = await db
			.select()
			.from(cmsPages)
			.where(eq(cmsPages.id, id));
		if (!existing) throw new NotFoundException(`CMS page '${id}' not found`);

		const nextRev = existing.currentRevision + 1;
		const [updated] = await db
			.update(cmsPages)
			.set({
				title: body.title,
				seoTitle: body.seoTitle ?? existing.seoTitle,
				seoDescription: body.seoDescription ?? existing.seoDescription,
				draftSectionsJson: body.sections,
				currentRevision: nextRev,
				updatedByUserId: req.principal?.userId ?? null,
				updatedAt: new Date(),
			})
			.where(eq(cmsPages.id, id))
			.returning();

		await db.insert(cmsPageRevisions).values({
			pageId: id,
			revisionNumber: nextRev,
			title: body.title,
			seoTitle: body.seoTitle ?? null,
			seoDescription: body.seoDescription ?? null,
			sectionsJson: body.sections,
			changeNote: body.changeNote ?? "Draft saved",
			createdByUserId: req.principal?.userId ?? null,
		});

		await this.recordAudit(req, "cms.page.draft_saved", "cms_page", id, {
			slug: existing.slug,
			revisionNumber: nextRev,
		});

		return { page: updated };
	}

	@Post("pages/:id/publish")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminPublishCmsPage",
		summary:
			"Publish the current draft of a CMS page and trigger event-driven public projection invalidation",
	})
	async publishPage(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
		const db = this.getDb();
		const [existing] = await db
			.select()
			.from(cmsPages)
			.where(eq(cmsPages.id, id));
		if (!existing) throw new NotFoundException(`CMS page '${id}' not found`);

		const now = new Date();
		const [published] = await db
			.update(cmsPages)
			.set({
				status: "published",
				publishedSectionsJson: existing.draftSectionsJson,
				publishedRevision: existing.currentRevision,
				publishedAt: now,
				updatedByUserId: req.principal?.userId ?? null,
				updatedAt: now,
			})
			.where(eq(cmsPages.id, id))
			.returning();

		await this.projections.publishContentChanged({
			aggregateType: "cms_page",
			aggregateId: id,
			projectionKeys: [
				`page:${existing.slug}`,
				...(existing.slug === "home" ? ["bootstrap"] : []),
			],
		});

		await this.recordAudit(req, "cms.page.published", "cms_page", id, {
			slug: existing.slug,
			publishedRevision: existing.currentRevision,
		});

		return { page: published };
	}

	@Post("pages/:id/rollback")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminRollbackCmsPage",
		summary:
			"Roll back a CMS page to a prior immutable revision and immediately update public projections",
	})
	async rollbackPage(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(rollbackCmsPageSchema))
		body: { revisionNumber: number; changeNote?: string },
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [existing] = await db
			.select()
			.from(cmsPages)
			.where(eq(cmsPages.id, id));
		if (!existing) throw new NotFoundException(`CMS page '${id}' not found`);

		const revisions = await db
			.select()
			.from(cmsPageRevisions)
			.where(eq(cmsPageRevisions.pageId, id));
		const target = revisions.find(
			(r) => r.revisionNumber === body.revisionNumber,
		);
		if (!target) {
			throw new NotFoundException(
				`Revision ${body.revisionNumber} not found for page '${id}'`,
			);
		}

		const nextRev = existing.currentRevision + 1;
		const now = new Date();
		const [rolledBack] = await db
			.update(cmsPages)
			.set({
				title: target.title,
				seoTitle: target.seoTitle,
				seoDescription: target.seoDescription,
				draftSectionsJson: target.sectionsJson,
				publishedSectionsJson: target.sectionsJson,
				status: "published",
				currentRevision: nextRev,
				publishedRevision: nextRev,
				publishedAt: now,
				updatedByUserId: req.principal?.userId ?? null,
				updatedAt: now,
			})
			.where(eq(cmsPages.id, id))
			.returning();

		await db.insert(cmsPageRevisions).values({
			pageId: id,
			revisionNumber: nextRev,
			title: target.title,
			seoTitle: target.seoTitle,
			seoDescription: target.seoDescription,
			sectionsJson: target.sectionsJson,
			changeNote:
				body.changeNote ?? `Rolled back to revision ${body.revisionNumber}`,
			createdByUserId: req.principal?.userId ?? null,
		});

		await this.projections.publishContentChanged({
			aggregateType: "cms_page",
			aggregateId: id,
			projectionKeys: [
				`page:${existing.slug}`,
				...(existing.slug === "home" ? ["bootstrap"] : []),
			],
		});

		await this.recordAudit(req, "cms.page.rolled_back", "cms_page", id, {
			slug: existing.slug,
			fromRevision: body.revisionNumber,
			newRevision: nextRev,
		});

		return { page: rolledBack };
	}

	@Get("settings")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminGetSiteSettings",
		summary:
			"Read global site settings, navigation, contact and WhatsApp config",
	})
	async getSettings() {
		const db = this.getDb();
		const [row] = await db
			.select()
			.from(siteSettings)
			.where(eq(siteSettings.key, "default"));
		return { settings: row ?? null };
	}

	@Patch("settings")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminUpdateSiteSettings",
		summary:
			"Update global site settings/navigation and trigger bootstrap projection rebuild",
	})
	async updateSettings(
		@Body(new ZodValidationPipe(updateSiteSettingsSchema))
		body: Record<string, unknown>,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [updated] = await db
			.update(siteSettings)
			.set({
				...body,
				updatedByUserId: req.principal?.userId ?? null,
				updatedAt: new Date(),
			})
			.where(eq(siteSettings.key, "default"))
			.returning();

		await this.projections.publishContentChanged({
			aggregateType: "site_settings",
			aggregateId: "default",
			projectionKeys: ["bootstrap"],
		});

		await this.recordAudit(
			req,
			"cms.settings.updated",
			"site_settings",
			"default",
		);
		return { settings: updated };
	}

	@Get("service-categories")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListServiceCategories",
		summary: "List all CMS-managed event service categories",
	})
	async listServiceCategories() {
		const db = this.getDb();
		const categories = await db
			.select()
			.from(serviceCategories)
			.orderBy(asc(serviceCategories.displayOrder));
		return { categories };
	}

	@Post("service-categories")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminCreateServiceCategory",
		summary: "Create a service category and rebuild public projections",
	})
	async createServiceCategory(
		@Body(new ZodValidationPipe(upsertServiceCategorySchema))
		body: typeof serviceCategories.$inferInsert,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [created] = await db
			.insert(serviceCategories)
			.values(body)
			.returning();
		await this.projections.publishContentChanged({
			aggregateType: "service_category",
			aggregateId: created?.id ?? body.slug,
			projectionKeys: ["bootstrap", "services"],
		});
		await this.recordAudit(
			req,
			"cms.category.created",
			"service_category",
			created?.id ?? body.slug,
		);
		return { category: created };
	}

	@Patch("service-categories/:id")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminUpdateServiceCategory",
		summary: "Update a service category and rebuild public projections",
	})
	async updateServiceCategory(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(upsertServiceCategorySchema.partial()))
		body: Partial<typeof serviceCategories.$inferInsert>,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [updated] = await db
			.update(serviceCategories)
			.set({ ...body, updatedAt: new Date() })
			.where(eq(serviceCategories.id, id))
			.returning();
		if (!updated) throw new NotFoundException(`Category '${id}' not found`);
		await this.projections.publishContentChanged({
			aggregateType: "service_category",
			aggregateId: id,
			projectionKeys: ["bootstrap", "services", "works", "gallery"],
		});
		await this.recordAudit(req, "cms.category.updated", "service_category", id);
		return { category: updated };
	}

	@Get("works")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListWorks",
		summary: "List all portfolio works (powering /works and /gallery)",
	})
	async listWorks() {
		const db = this.getDb();
		const rows = await db.select().from(works).orderBy(asc(works.displayOrder));
		return { works: rows };
	}

	@Post("works")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminCreateWork",
		summary:
			"Create a portfolio work tagged to categories and rebuild works & gallery projections",
	})
	async createWork(
		@Body(new ZodValidationPipe(upsertWorkSchema))
		body: {
			slug: string;
			title: string;
			summary: string;
			editorialBody?: string | null;
			eventDateLabel?: string | null;
			locationLabel?: string | null;
			coverImageUrl: string;
			coverImageAlt: string;
			categoryIds: string[];
			mediaItems: Array<{
				id: string;
				url: string;
				alt: string;
				caption?: string;
				mediaType: "photo" | "video";
			}>;
			isFeatured: boolean;
			isPublished: boolean;
			displayOrder: number;
		},
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [created] = await db
			.insert(works)
			.values({
				slug: body.slug,
				title: body.title,
				summary: body.summary,
				editorialBody: body.editorialBody ?? null,
				eventDateLabel: body.eventDateLabel ?? null,
				locationLabel: body.locationLabel ?? null,
				coverImageUrl: body.coverImageUrl,
				coverImageAlt: body.coverImageAlt,
				mediaItemsJson: body.mediaItems,
				isFeatured: body.isFeatured,
				isPublished: body.isPublished,
				displayOrder: body.displayOrder,
			})
			.returning();

		if (created) {
			for (const categoryId of body.categoryIds) {
				await db
					.insert(workCategoryLinks)
					.values({ workId: created.id, categoryId })
					.onConflictDoNothing();
			}
		}

		await this.projections.publishContentChanged({
			aggregateType: "work",
			aggregateId: created?.id ?? body.slug,
			projectionKeys: ["bootstrap", "works", "gallery"],
		});

		await this.recordAudit(
			req,
			"cms.work.created",
			"work",
			created?.id ?? body.slug,
		);
		return { work: created };
	}

	@Get("faqs")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListFaqs",
		summary: "List all CMS-managed FAQs",
	})
	async listFaqs() {
		const db = this.getDb();
		const rows = await db.select().from(faqs).orderBy(asc(faqs.displayOrder));
		return { faqs: rows };
	}

	@Post("faqs")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminCreateFaq",
		summary: "Create an FAQ and rebuild public FAQ projections",
	})
	async createFaq(
		@Body(new ZodValidationPipe(upsertFaqSchema))
		body: typeof faqs.$inferInsert,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [created] = await db.insert(faqs).values(body).returning();
		await this.projections.publishContentChanged({
			aggregateType: "faq",
			aggregateId: created?.id ?? "faq",
			projectionKeys: ["bootstrap", "faqs"],
		});
		await this.recordAudit(req, "cms.faq.created", "faq", created?.id ?? "faq");
		return { faq: created };
	}

	@Get("legal")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListLegalDocuments",
		summary: "List all versioned legal policy documents",
	})
	async listLegal() {
		const db = this.getDb();
		const rows = await db
			.select()
			.from(legalDocuments)
			.orderBy(asc(legalDocuments.slug));
		return { documents: rows };
	}

	@Put("legal/:slug")
	@RequirePermissions("cms.publish")
	@ApiOperation({
		operationId: "adminUpsertLegalDocument",
		summary:
			"Update a versioned legal policy and rebuild its public projection",
	})
	async upsertLegal(
		@Param("slug") slug: string,
		@Body(new ZodValidationPipe(upsertLegalDocSchema))
		body: {
			title: string;
			version: string;
			bodyMarkdown: string;
			isPublished: boolean;
		},
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const now = new Date();
		const [doc] = await db
			.insert(legalDocuments)
			.values({
				slug,
				title: body.title,
				version: body.version,
				bodyMarkdown: body.bodyMarkdown,
				isPublished: body.isPublished,
				publishedAt: body.isPublished ? now : null,
				updatedByUserId: req.principal?.userId ?? null,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: legalDocuments.slug,
				set: {
					title: body.title,
					version: body.version,
					bodyMarkdown: body.bodyMarkdown,
					isPublished: body.isPublished,
					publishedAt: body.isPublished ? now : null,
					updatedByUserId: req.principal?.userId ?? null,
					updatedAt: now,
				},
			})
			.returning();

		await this.projections.publishContentChanged({
			aggregateType: "legal_document",
			aggregateId: slug,
			projectionKeys: [`legal:${slug}`],
		});

		await this.recordAudit(req, "cms.legal.updated", "legal_document", slug, {
			version: body.version,
			isPublished: body.isPublished,
		});
		return { document: doc };
	}

	@Get("projections")
	@RequirePermissions("cms.read")
	@ApiOperation({
		operationId: "adminListPublishProjections",
		summary:
			"Inspect current public projection versions, ETags, and timestamps",
	})
	async listProjections() {
		const projections = await this.projections.listProjections();
		return { projections };
	}
}
