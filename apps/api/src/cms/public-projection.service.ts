import crypto from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	asc,
	cmsPages,
	createQueryDb,
	eq,
	faqs,
	legalDocuments,
	outboxEvents,
	publishProjections,
	serviceCategories,
	services,
	siteSettings,
	workCategoryLinks,
	works,
} from "@nachee/database";
import { Injectable } from "@nestjs/common";
import {
	getOrLoadPublicCache,
	invalidatePublicCache,
} from "../common/public-read-cache.js";

export interface ProjectionEnvelope<T = Record<string, unknown>> {
	projectionKey: string;
	version: number;
	etag: string;
	publishedAt: string;
	data: T;
}

/**
 * Event-driven public read-projection builder (§8.5, §15.3, FR-18, ARC-05).
 * - Rebuilds targeted public projections immediately on published admin mutations.
 * - Never includes draft sections, unpublished pages, or private records.
 * - Zero continuous database polling.
 */
@Injectable()
export class PublicProjectionService {
	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	private computeEtag(payload: unknown): string {
		const hash = crypto
			.createHash("sha256")
			.update(JSON.stringify(payload))
			.digest("hex")
			.slice(0, 24);
		return `"${hash}"`;
	}

	private async computeProjectionPayload(
		projectionKey: string,
	): Promise<Record<string, unknown> | null> {
		const db = this.getDb();

		if (projectionKey === "bootstrap") {
			const [settings] = await db
				.select()
				.from(siteSettings)
				.where(eq(siteSettings.key, "default"));
			const categories = await db
				.select()
				.from(serviceCategories)
				.where(eq(serviceCategories.isPublished, true))
				.orderBy(asc(serviceCategories.displayOrder));
			const publishedWorks = await db
				.select()
				.from(works)
				.where(eq(works.isPublished, true))
				.orderBy(asc(works.displayOrder));
			const publishedFaqs = await db
				.select()
				.from(faqs)
				.where(eq(faqs.isPublished, true))
				.orderBy(asc(faqs.displayOrder));
			const [homePage] = await db
				.select()
				.from(cmsPages)
				.where(eq(cmsPages.slug, "home"));

			return {
				settings: settings ?? {
					businessName: "Nachee Events",
					contactPhone: "+234185238828",
					whatsappVerified: false,
					instagramUrl: "https://www.instagram.com/nachee_events/",
				},
				categories,
				featuredWorks: publishedWorks.filter((w) => w.isFeatured),
				faqs: publishedFaqs,
				homeSections:
					homePage?.status === "published"
						? homePage.publishedSectionsJson
						: [],
			};
		}

		if (projectionKey === "services") {
			const categories = await db
				.select()
				.from(serviceCategories)
				.where(eq(serviceCategories.isPublished, true))
				.orderBy(asc(serviceCategories.displayOrder));
			const items = await db
				.select()
				.from(services)
				.where(eq(services.isPublished, true))
				.orderBy(asc(services.displayOrder));
			return { categories, services: items };
		}

		if (projectionKey === "works" || projectionKey === "gallery") {
			const publishedWorks = await db
				.select()
				.from(works)
				.where(eq(works.isPublished, true))
				.orderBy(asc(works.displayOrder));
			const links = await db.select().from(workCategoryLinks);
			const categories = await db
				.select()
				.from(serviceCategories)
				.where(eq(serviceCategories.isPublished, true))
				.orderBy(asc(serviceCategories.displayOrder));
			const catById = new Map(categories.map((c) => [c.id, c]));

			const enrichedWorks = publishedWorks.map((w) => {
				const catIds = links
					.filter((l) => l.workId === w.id)
					.map((l) => l.categoryId);
				const matchedCategories = catIds
					.map((id) => catById.get(id))
					.filter((c): c is NonNullable<typeof c> => Boolean(c));
				return {
					...w,
					categories: matchedCategories.map((c) => ({
						id: c.id,
						slug: c.slug,
						name: c.name,
					})),
				};
			});

			if (projectionKey === "works") {
				return { works: enrichedWorks, categories };
			}

			// Gallery projection derives directly from published Works media (zero duplicate admin work)
			const galleryItems = enrichedWorks.flatMap((w) => {
				const primaryCategory = w.categories[0];
				const items =
					w.mediaItemsJson.length > 0
						? w.mediaItemsJson
						: [
								{
									id: `${w.id}-cover`,
									url: w.coverImageUrl,
									alt: w.coverImageAlt,
									caption: w.summary,
									mediaType: "photo" as const,
								},
							];
				return items.map((m) => ({
					id: `${w.id}-${m.id}`,
					workSlug: w.slug,
					title: w.title,
					caption: m.caption ?? w.summary,
					imageUrl: m.url,
					alt: m.alt,
					mediaType: m.mediaType,
					categorySlug: primaryCategory?.slug ?? "general",
					category: primaryCategory?.name ?? "Nachee Events",
				}));
			});

			return { items: galleryItems, categories };
		}

		if (projectionKey === "faqs") {
			const publishedFaqs = await db
				.select()
				.from(faqs)
				.where(eq(faqs.isPublished, true))
				.orderBy(asc(faqs.displayOrder));
			return { faqs: publishedFaqs };
		}

		if (projectionKey.startsWith("page:")) {
			const slug = projectionKey.slice("page:".length);
			const [page] = await db
				.select()
				.from(cmsPages)
				.where(eq(cmsPages.slug, slug));
			if (page?.status !== "published") {
				return null;
			}
			// Explicitly return ONLY publishedSectionsJson — never draftSectionsJson!
			return {
				id: page.id,
				slug: page.slug,
				title: page.title,
				seoTitle: page.seoTitle,
				seoDescription: page.seoDescription,
				publishedRevision: page.publishedRevision,
				publishedAt: page.publishedAt,
				sections: page.publishedSectionsJson,
			};
		}

		if (projectionKey.startsWith("legal:")) {
			const slug = projectionKey.slice("legal:".length);
			const [doc] = await db
				.select()
				.from(legalDocuments)
				.where(eq(legalDocuments.slug, slug));
			if (!doc?.isPublished) {
				return {
					slug,
					published: false,
					title: doc?.title ?? slug,
					bodyMarkdown: null,
				};
			}
			return {
				slug: doc.slug,
				published: true,
				title: doc.title,
				version: doc.version,
				bodyMarkdown: doc.bodyMarkdown,
				publishedAt: doc.publishedAt,
			};
		}

		return null;
	}

	async rebuildProjection(
		projectionKey: string,
	): Promise<ProjectionEnvelope | null> {
		const db = this.getDb();
		const payload = await this.computeProjectionPayload(projectionKey);
		if (!payload) {
			await db
				.delete(publishProjections)
				.where(eq(publishProjections.projectionKey, projectionKey));
			return null;
		}

		const [existing] = await db
			.select()
			.from(publishProjections)
			.where(eq(publishProjections.projectionKey, projectionKey));

		const nextVersion = (existing?.version ?? 0) + 1;
		const etag = this.computeEtag({ v: nextVersion, payload });
		const now = new Date();
		const r2ObjectKey = `projections/${projectionKey.replace(":", "/")}/v${nextVersion}.json`;

		await db
			.insert(publishProjections)
			.values({
				projectionKey,
				version: nextVersion,
				etag,
				r2ObjectKey,
				payloadJson: payload,
				publishedAt: now,
			})
			.onConflictDoUpdate({
				target: publishProjections.projectionKey,
				set: {
					version: nextVersion,
					etag,
					r2ObjectKey,
					payloadJson: payload,
					publishedAt: now,
				},
			});

		return {
			projectionKey,
			version: nextVersion,
			etag,
			publishedAt: now.toISOString(),
			data: payload,
		};
	}

	/**
	 * Records a durable outbox event and immediately dispatches targeted projection rebuilds
	 * (post-commit event-driven publishing with zero continuous polling).
	 */
	async publishContentChanged(input: {
		aggregateType: string;
		aggregateId: string;
		projectionKeys: string[];
	}): Promise<void> {
		const db = this.getDb();
		const [eventRow] = await db
			.insert(outboxEvents)
			.values({
				eventType: "cms.public_content_changed",
				aggregateType: input.aggregateType,
				aggregateId: input.aggregateId,
				payloadJson: { projectionKeys: input.projectionKeys },
				status: "pending",
			})
			.returning();

		try {
			const uniqueKeys = [...new Set(input.projectionKeys)];
			for (const key of uniqueKeys) {
				invalidatePublicCache(`projection:${key}`);
				await this.rebuildProjection(key);
			}
			if (eventRow) {
				await db
					.update(outboxEvents)
					.set({
						status: "processed",
						attempts: 1,
						processedAt: new Date(),
					})
					.where(eq(outboxEvents.id, eventRow.id));
			}
		} catch (error) {
			if (eventRow) {
				await db
					.update(outboxEvents)
					.set({
						status: "failed",
						attempts: 1,
						lastError:
							error instanceof Error
								? error.message
								: "Projection rebuild error",
					})
					.where(eq(outboxEvents.id, eventRow.id));
			}
			throw error;
		}
	}

	async getProjection(
		projectionKey: string,
	): Promise<ProjectionEnvelope | null> {
		return getOrLoadPublicCache(
			`projection:${projectionKey}`,
			30_000,
			async () => {
				const db = this.getDb();
				const [cached] = await db
					.select()
					.from(publishProjections)
					.where(eq(publishProjections.projectionKey, projectionKey));

				if (cached) {
					return {
						projectionKey: cached.projectionKey,
						version: cached.version,
						etag: cached.etag,
						publishedAt: cached.publishedAt.toISOString(),
						data: cached.payloadJson,
					};
				}

				return this.rebuildProjection(projectionKey);
			},
		);
	}

	async listProjections() {
		const db = this.getDb();
		return db
			.select({
				projectionKey: publishProjections.projectionKey,
				version: publishProjections.version,
				etag: publishProjections.etag,
				r2ObjectKey: publishProjections.r2ObjectKey,
				publishedAt: publishProjections.publishedAt,
			})
			.from(publishProjections);
	}

	async buildSitemapXml(baseOrigin: string): Promise<string> {
		const db = this.getDb();
		const origin = baseOrigin.replace(/\/+$/, "");
		const categories = await db
			.select({
				slug: serviceCategories.slug,
				updatedAt: serviceCategories.updatedAt,
			})
			.from(serviceCategories)
			.where(eq(serviceCategories.isPublished, true));
		const publishedWorks = await db
			.select({ slug: works.slug, updatedAt: works.updatedAt })
			.from(works)
			.where(eq(works.isPublished, true));

		const staticPaths = [
			"/",
			"/about",
			"/services",
			"/works",
			"/gallery",
			"/events",
			"/courses",
			"/consult",
			"/faqs",
		];

		const urls = [
			...staticPaths.map((p) => `<url><loc>${origin}${p}</loc></url>`),
			...categories.map(
				(c) => `<url><loc>${origin}/services/${c.slug}</loc></url>`,
			),
			...publishedWorks.map(
				(w) => `<url><loc>${origin}/works/detail/${w.slug}</loc></url>`,
			),
		];

		return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
	}
}
