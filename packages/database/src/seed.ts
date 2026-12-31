import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { and, eq } from "drizzle-orm";
import { createQueryDb } from "./client.js";
import {
	accounts,
	permissions,
	rolePermissions,
	roles,
	userRoles,
	users,
} from "./schema/auth.js";
import {
	cmsPageRevisions,
	cmsPages,
	faqs,
	legalDocuments,
	serviceCategories,
	siteSettings,
	workCategoryLinks,
	works,
} from "./schema/cms.js";

export const DEFAULT_SEEDED_ADMIN = {
	id: "user_super_admin_nachee",
	accountId: "acct_super_admin_nachee",
	name: "Nachee Super Admin",
	email: "admin@nachee-events.com",
	initialPassword: "ChangeMe!Nachee2026",
} as const;

export const DEFAULT_SEEDED_LEARNER = {
	id: "user_learner_nachee_test",
	accountId: "acct_learner_nachee_test",
	name: "Adaora Nwosu",
	email: "learner@nachee-events.com",
	initialPassword: "Learner!Nachee2026",
} as const;

function hashBetterAuthPassword(password: string): string {
	const salt = crypto.randomBytes(16).toString("hex");
	const key = crypto
		.scryptSync(password.normalize("NFKC"), salt, 64, {
			N: 16384,
			r: 16,
			p: 1,
			maxmem: 128 * 16384 * 16 * 2,
		})
		.toString("hex");
	return `${salt}:${key}`;
}

export const DEFAULT_ROLES = [
	{
		code: "super_admin",
		name: "Super Administrator",
		description: "Full system, security, RBAC, and operational authority",
		requiresMfa: true,
	},
	{
		code: "admin",
		name: "Administrator",
		description:
			"Operational management across CMS, events, courses, and bookings",
		requiresMfa: true,
	},
	{
		code: "content_editor",
		name: "Content Editor",
		description:
			"CMS pages, services, portfolio works, FAQs, and legal drafts/publishing",
		requiresMfa: true,
	},
	{
		code: "finance_manager",
		name: "Finance Manager",
		description: "Payments, invoices, reconciliations, and restricted refunds",
		requiresMfa: true,
	},
	{
		code: "support_agent",
		name: "Support Agent",
		description: "Enquiries, learner support, and audited session transfers",
		requiresMfa: true,
	},
	{
		code: "learner",
		name: "Learner",
		description: "Verified account holder eligible to enroll in cohorts",
		requiresMfa: false,
	},
	{
		code: "customer",
		name: "Customer",
		description:
			"Optional registered account holder managing own enquiries/bookings",
		requiresMfa: false,
	},
] as const;

export const DEFAULT_PERMISSIONS = [
	{ code: "admin.users.read", description: "View staff and user accounts" },
	{
		code: "admin.users.write",
		description: "Manage user roles and account status",
	},
	{
		code: "admin.roles.read",
		description: "View roles and permission matrices",
	},
	{
		code: "admin.roles.write",
		description: "Manage roles and permission grants",
	},
	{
		code: "admin.audit.read",
		description: "View append-only operational audit logs",
	},
	{ code: "cms.read", description: "Read CMS drafts, revisions and settings" },
	{ code: "cms.write", description: "Create and edit CMS drafts and works" },
	{
		code: "cms.publish",
		description: "Publish public pages and invalidate projections",
	},
	{ code: "enquiries.read", description: "View guest consultation enquiries" },
	{
		code: "enquiries.write",
		description: "Update enquiry status and staff notes",
	},
	{
		code: "media.write",
		description: "Upload and manage public/private media assets",
	},
	{
		code: "courses.read",
		description: "View courses, versions, and cohorts in Admin",
	},
	{
		code: "courses.write",
		description: "Create and publish courses, versions, and cohorts",
	},
	{ code: "finance.refund", description: "Issue audited payment refunds" },
	{
		code: "learning.session.transfer",
		description: "Support audited learner session transfers",
	},
] as const;

/**
 * Exact 15 owner-supplied Event Service Categories (§2.3, FR-02, ARC-20).
 */
export const DEFAULT_SERVICE_CATEGORIES = [
	{
		displayOrder: 1,
		slug: "weddings-traditional-and-white",
		name: "Weddings (Traditional & White)",
		groupName: "Milestones & Weddings",
		summary:
			"Full-service traditional and white wedding orchestration, styling, guest hospitality, and bespoke tiered wedding cakes.",
	},
	{
		displayOrder: 2,
		slug: "birthday-celebrations",
		name: "Birthday Celebrations",
		groupName: "Milestones & Weddings",
		summary:
			"Bespoke milestone birthdays styled with curated floral design, guest flow, and sculptural celebration cakes.",
	},
	{
		displayOrder: 3,
		slug: "corporate-events",
		name: "Corporate Events",
		groupName: "Corporate & Institutions",
		summary:
			"Executive hospitality, staging, vendor management, and seamless corporate event production.",
	},
	{
		displayOrder: 4,
		slug: "church-and-religious-events",
		name: "Church & Religious Events",
		groupName: "Celebrations & Community",
		summary:
			"Thoughtful planning and logistics for conventions, thanksgivings, dedications, and faith gatherings.",
	},
	{
		displayOrder: 5,
		slug: "conferences-and-seminars",
		name: "Conferences & Seminars",
		groupName: "Corporate & Institutions",
		summary:
			"Structured registration flow, stage direction, speaker hospitality, and multi-session seminar operations.",
	},
	{
		displayOrder: 6,
		slug: "concerts-and-festivals",
		name: "Concerts & Festivals",
		groupName: "Celebrations & Community",
		summary:
			"High-energy live production logistics, crowd hospitality, vendor coordination, and show-day execution.",
	},
	{
		displayOrder: 7,
		slug: "bridal-and-baby-showers",
		name: "Bridal & Baby Showers",
		groupName: "Milestones & Weddings",
		summary:
			"Warm, intimate shower styling paired with custom dessert tables and artisanal celebration cakes.",
	},
	{
		displayOrder: 8,
		slug: "proposals-and-engagements",
		name: "Proposals & Engagements",
		groupName: "Milestones & Weddings",
		summary:
			"Discreet romantic staging, floral moments, photography coordination, and celebration details.",
	},
	{
		displayOrder: 9,
		slug: "anniversaries",
		name: "Anniversaries",
		groupName: "Milestones & Weddings",
		summary:
			"Elevated anniversary dinners, vow renewals, and bespoke milestone cake artistry.",
	},
	{
		displayOrder: 10,
		slug: "graduation-parties",
		name: "Graduation Parties",
		groupName: "Celebrations & Community",
		summary:
			"Joyful academic milestone celebrations with custom styling, catering coordination, and celebration cakes.",
	},
	{
		displayOrder: 11,
		slug: "product-launches",
		name: "Product Launches",
		groupName: "Corporate & Institutions",
		summary:
			"Brand-aligned launch environments, media moments, VIP hospitality, and crisp run-of-show management.",
	},
	{
		displayOrder: 12,
		slug: "award-ceremonies",
		name: "Award Ceremonies",
		groupName: "Corporate & Institutions",
		summary:
			"Red-carpet arrival, gala dining, stage cues, and distinguished honors production.",
	},
	{
		displayOrder: 13,
		slug: "private-and-intimate-parties",
		name: "Private & Intimate Parties",
		groupName: "Celebrations & Community",
		summary:
			"Tailored private dinners, house celebrations, and bespoke pastry experiences for close circles.",
	},
	{
		displayOrder: 14,
		slug: "cultural-and-traditional-events",
		name: "Cultural & Traditional Events",
		groupName: "Celebrations & Community",
		summary:
			"Respectful, vibrant coordination honoring heritage protocols, family hosting, and ceremonial details.",
	},
	{
		displayOrder: 15,
		slug: "charity-and-fundraising-events",
		name: "Charity & Fundraising Events",
		groupName: "Corporate & Institutions",
		summary:
			"Purpose-driven galas, donor hospitality, auction flow, and seamless fundraising operations.",
	},
] as const;

const DEFAULT_CMS_PAGES = [
	{
		slug: "home",
		title: "Home",
		seoTitle: "Nachee Events — Event Management, Bespoke Baking & Courses",
		seoDescription:
			"Boutique events management across 15 categories, sculptural celebration baking, curated works, special trainings, and cohort-based courses.",
		sections: [
			{
				id: "home-hero",
				type: "hero",
				visible: true,
				order: 0,
				eyebrow: "Events Management • Bespoke Baking • Courses",
				heading: "Meet Nachee Events.",
				body: "Boutique events management, sculptural celebration baking, and cohort-based learning — crafted with warmth and calm precision.",
				ctaLabel: "Book a Consultation",
				ctaHref: "/consult",
				mediaUrl: "/images/hero-luxury-bright.jpg",
				mediaAlt:
					"Sunlit luxury wedding reception hall with tall arched windows",
			},
			{
				id: "home-statement",
				type: "rich_text",
				visible: true,
				order: 1,
				eyebrow: "Events Management & Artisan Baking",
				heading: "Gatherings shaped with soul, craft, and effortless flow.",
				body: "From traditional and white weddings to executive launches and sculptural celebration cakes, every detail is directed under one roof.",
				ctaLabel: "About Us",
				ctaHref: "/about",
				mediaUrl: "/images/story-studio.jpg",
				mediaAlt: "Sunlit Nachee Events design and baking studio worktable",
			},
		],
	},
	{
		slug: "about",
		title: "About Nachee Events",
		seoTitle: "About — Nachee Events",
		seoDescription:
			"Warm hospitality and operational precision across events management, bespoke baking, and cohort-based courses.",
		sections: [
			{
				id: "about-hero",
				type: "hero",
				visible: true,
				order: 0,
				eyebrow: "About Nachee Events",
				heading: "Warm Hospitality. Calm Precision.",
				body: "Nachee Events is an events management and baking studio dedicated to thoughtful celebrations, curated portfolio works, special trainings, and cohort-based courses.",
				mediaUrl: "/images/hero-luxury-bright.jpg",
				mediaAlt: "Sunlit luxury wedding reception hall",
			},
		],
	},
	{
		slug: "services",
		title: "Event Management & Baking Services",
		seoTitle: "Services (15 Event Categories) — Nachee Events",
		seoDescription:
			"Explore all 15 CMS-managed event categories and bespoke celebration baking services.",
		sections: [
			{
				id: "services-intro",
				type: "rich_text",
				visible: true,
				order: 0,
				eyebrow: "All 15 Event Categories",
				heading: "Event Management & Baking",
				body: "Select any occasion to view our approach, related works, and start a contextual consultation.",
			},
		],
	},
	{
		slug: "works",
		title: "Curated Works",
		seoTitle: "Portfolio & Works — Nachee Events",
		seoDescription:
			"Selected past weddings, corporate productions, milestone celebrations, and bespoke cakes.",
		sections: [],
	},
	{
		slug: "gallery",
		title: "Nachee Gallery",
		seoTitle: "Photo & Video Gallery — Nachee Events",
		seoDescription:
			"Visual photo and video wall across all 15 Nachee Events categories and bespoke baking studio.",
		sections: [],
	},
	{
		slug: "consult",
		title: "Book a Consultation",
		seoTitle: "Consult & Event Enquiry — Nachee Events",
		seoDescription:
			"Request an event management or bespoke baking consultation with direct WhatsApp handoff.",
		sections: [],
	},
	{
		slug: "faqs",
		title: "Frequently Asked Questions",
		seoTitle: "FAQs — Nachee Events",
		seoDescription:
			"Answers about consultations, event bookings, special trainings, and cohort-based courses.",
		sections: [],
	},
] as const;

const DEFAULT_WORKS = [
	{
		slug: "sunlit-grand-wedding-reception",
		title: "Sunlit Grand Wedding Reception",
		summary:
			"Full-service floral installation, table design, lighting direction, and guest hospitality.",
		editorialBody:
			"An airy architectural reception hall styled with crisp white linens, cascading orchids, and attentive full-day coordination.",
		coverImageUrl: "/images/hero-luxury-bright.jpg",
		coverImageAlt:
			"Sunlit grand wedding reception hall with tall arched windows and white florals",
		categorySlugs: ["weddings-traditional-and-white"],
		isFeatured: true,
		displayOrder: 1,
		mediaItems: [
			{
				id: "m-1",
				url: "/images/hero-luxury-bright.jpg",
				alt: "Sunlit grand wedding reception hall",
				caption:
					"Arched-window floral reception hall and crisp linen tablescapes.",
				mediaType: "photo" as const,
			},
		],
	},
	{
		slug: "sculptural-three-tier-celebration-cake",
		title: "Sculptural Three-Tier Celebration Cake",
		summary:
			"Matte fondant finish with handcrafted blush-pink and deep-plum sugar florals.",
		editorialBody:
			"Conceived in our baking studio to pair seamlessly with the celebration's floral palette and architectural staging.",
		coverImageUrl: "/images/editorial-cake-bright.jpg",
		coverImageAlt:
			"Sculptural three-tier white celebration cake with blush sugar florals on marble",
		categorySlugs: ["birthday-celebrations", "weddings-traditional-and-white"],
		isFeatured: true,
		displayOrder: 2,
		mediaItems: [
			{
				id: "m-2",
				url: "/images/editorial-cake-bright.jpg",
				alt: "Sculptural three-tier celebration cake",
				caption:
					"Matte white fondant with blush and plum sugar florals on travertine marble.",
				mediaType: "photo" as const,
			},
		],
	},
	{
		slug: "blush-rose-editorial-tablescape",
		title: "Blush Rose Editorial Tablescape",
		summary:
			"Crisp white linens, crystal glassware, and layered floral styling for an intimate reception.",
		editorialBody:
			"Warm taper candlelight and lush blush-pink garden roses designed for effortless conversation and guest comfort.",
		coverImageUrl: "/images/story-wedding.jpg",
		coverImageAlt: "Blush rose editorial dining tablescape",
		categorySlugs: ["weddings-traditional-and-white", "anniversaries"],
		isFeatured: true,
		displayOrder: 3,
		mediaItems: [
			{
				id: "m-3",
				url: "/images/story-wedding.jpg",
				alt: "Blush rose editorial tablescape",
				caption:
					"Crystal glassware, taper candles, and layered garden rose styling.",
				mediaType: "photo" as const,
			},
		],
	},
	{
		slug: "executive-gala-and-product-launch",
		title: "Executive Gala & Product Launch",
		summary:
			"Contemporary architectural lounge staging, warm lighting, and seamless evening flow.",
		editorialBody:
			"Multi-vendor corporate production spanning VIP arrival, lighting direction, lounge seating, and run-of-show cues.",
		coverImageUrl: "/images/story-corporate.jpg",
		coverImageAlt: "Upscale corporate gala and product launch evening",
		categorySlugs: ["corporate-events", "product-launches", "award-ceremonies"],
		isFeatured: false,
		displayOrder: 4,
		mediaItems: [
			{
				id: "m-4",
				url: "/images/story-corporate.jpg",
				alt: "Executive gala evening",
				caption: "Contemporary architectural lounge staging and lighting.",
				mediaType: "photo" as const,
			},
		],
	},
	{
		slug: "sunlit-studio-cake-and-floral-prep",
		title: "Sunlit Studio Cake & Floral Preparation",
		summary:
			"Soft blush styling paired with bespoke celebration bakes and curated seating.",
		editorialBody:
			"Inside the Nachee Events studio where floral design and bespoke celebration baking come together before event day.",
		coverImageUrl: "/images/story-studio.jpg",
		coverImageAlt: "Sunlit baking and floral styling studio",
		categorySlugs: ["bridal-and-baby-showers", "private-and-intimate-parties"],
		isFeatured: false,
		displayOrder: 5,
		mediaItems: [
			{
				id: "m-5",
				url: "/images/story-studio.jpg",
				alt: "Sunlit studio preparation",
				caption:
					"Behind-the-scenes floral and cake preparation in natural daylight.",
				mediaType: "photo" as const,
			},
		],
	},
] as const;

const DEFAULT_FAQS = [
	{
		category: "Consultations",
		question:
			"Do I need an account to request a consultation or register for a special event?",
		answer:
			"No. Consultation enquiries, service booking requests, and special event registrations are all guest-accessible without creating an account.",
		displayOrder: 1,
	},
	{
		category: "Courses",
		question: "How do Nachee Events cohort courses work?",
		answer:
			"Courses run in scheduled cohorts on our dedicated learning platform with verified learner accounts, pinned curriculum versions, private HD lessons, and verified PDF certificates upon meeting completion criteria.",
		displayOrder: 2,
	},
	{
		category: "Services",
		question: "Can Nachee handle both event management and bespoke cakes?",
		answer:
			"Yes. Event management and baking are both core to Nachee Events. Share your occasion details via Consult and we will tailor a unified proposal.",
		displayOrder: 3,
	},
] as const;

const DEFAULT_LEGAL_DOCS = [
	{ slug: "privacy-policy", title: "Privacy Policy" },
	{ slug: "terms-of-service", title: "Terms of Service" },
	{
		slug: "refund-and-cancellation-policy",
		title: "Refund & Cancellation Policy",
	},
] as const;

export async function runSeed() {
	const rootEnvPath = path.resolve(
		path.dirname(fileURLToPath(import.meta.url)),
		"../../../.env",
	);
	if (fs.existsSync(rootEnvPath)) {
		for (const line of fs.readFileSync(rootEnvPath, "utf8").split(/\r?\n/)) {
			const trimmed = line.trim();
			if (!trimmed || trimmed.startsWith("#")) continue;
			const eqIdx = trimmed.indexOf("=");
			if (eqIdx === -1) continue;
			const key = trimmed.slice(0, eqIdx).trim();
			let val = trimmed.slice(eqIdx + 1).trim();
			if (
				(val.startsWith('"') && val.endsWith('"')) ||
				(val.startsWith("'") && val.endsWith("'"))
			) {
				val = val.slice(1, -1);
			}
			if (!(key in process.env)) {
				process.env[key] = val;
			}
		}
	}

	const url =
		process.env.DATABASE_URL ??
		"postgresql://nachee:nachee_dev_password@127.0.0.1:5433/nachee_events";
	const driver =
		process.env.DATABASE_DRIVER === "neon" || url.includes("neon.tech")
			? "neon"
			: "local";

	const db = createQueryDb({ url, driver });

	// 1. RBAC roles & permissions
	for (const role of DEFAULT_ROLES) {
		await db.insert(roles).values(role).onConflictDoNothing({
			target: roles.code,
		});
	}

	for (const perm of DEFAULT_PERMISSIONS) {
		await db.insert(permissions).values(perm).onConflictDoNothing({
			target: permissions.code,
		});
	}

	const [superAdmin] = await db
		.select()
		.from(roles)
		.where(eq(roles.code, "super_admin"));

	if (superAdmin) {
		const allPerms = await db.select().from(permissions);
		for (const perm of allPerms) {
			await db
				.insert(rolePermissions)
				.values({ roleId: superAdmin.id, permissionId: perm.id })
				.onConflictDoNothing();
		}

		// 1b. Seed default database-backed Super Admin (never overwrites existing password on re-seed)
		await db
			.insert(users)
			.values({
				id: DEFAULT_SEEDED_ADMIN.id,
				name: DEFAULT_SEEDED_ADMIN.name,
				email: DEFAULT_SEEDED_ADMIN.email,
				emailVerified: true,
				twoFactorEnabled: false,
				isActive: true,
			})
			.onConflictDoNothing({ target: users.email });

		const [seededUser] = await db
			.select()
			.from(users)
			.where(eq(users.email, DEFAULT_SEEDED_ADMIN.email));

		if (seededUser) {
			const [existingCredential] = await db
				.select()
				.from(accounts)
				.where(
					and(
						eq(accounts.userId, seededUser.id),
						eq(accounts.providerId, "credential"),
					),
				);

			if (!existingCredential) {
				await db.insert(accounts).values({
					id: DEFAULT_SEEDED_ADMIN.accountId,
					accountId: seededUser.id,
					providerId: "credential",
					userId: seededUser.id,
					password: hashBetterAuthPassword(
						DEFAULT_SEEDED_ADMIN.initialPassword,
					),
				});
			}

			await db
				.insert(userRoles)
				.values({
					userId: seededUser.id,
					roleId: superAdmin.id,
					assignedBy: "system:seed",
				})
				.onConflictDoNothing();
		}
	}

	// 1c. Seed a test Learner account in non-production, or in production when SEED_TEST_LEARNER=true
	if (
		process.env.NODE_ENV !== "production" ||
		process.env.SEED_TEST_LEARNER === "true"
	) {
		const [learnerRole] = await db
			.select()
			.from(roles)
			.where(eq(roles.code, "learner"));

		if (learnerRole) {
			await db
				.insert(users)
				.values({
					id: DEFAULT_SEEDED_LEARNER.id,
					name: DEFAULT_SEEDED_LEARNER.name,
					email: DEFAULT_SEEDED_LEARNER.email,
					emailVerified: true,
					twoFactorEnabled: false,
					isActive: true,
				})
				.onConflictDoNothing({ target: users.email });

			const [seededLearner] = await db
				.select()
				.from(users)
				.where(eq(users.email, DEFAULT_SEEDED_LEARNER.email));

			if (seededLearner) {
				const [existingLearnerCred] = await db
					.select()
					.from(accounts)
					.where(
						and(
							eq(accounts.userId, seededLearner.id),
							eq(accounts.providerId, "credential"),
						),
					);

				if (!existingLearnerCred) {
					await db.insert(accounts).values({
						id: DEFAULT_SEEDED_LEARNER.accountId,
						accountId: seededLearner.id,
						providerId: "credential",
						userId: seededLearner.id,
						password: hashBetterAuthPassword(
							DEFAULT_SEEDED_LEARNER.initialPassword,
						),
					});
				}

				await db
					.insert(userRoles)
					.values({
						userId: seededLearner.id,
						roleId: learnerRole.id,
						assignedBy: "system:seed",
					})
					.onConflictDoNothing();
			}
		}
	}

	// 2. Site Settings
	await db
		.insert(siteSettings)
		.values({
			key: "default",
			businessName: "Nachee Events",
			tagline: "Events Management, Bespoke Baking & Cohort Courses",
			contactPhone: "+234185238828",
			whatsappVerified: false,
			instagramUrl: "https://www.instagram.com/nachee_events/",
		})
		.onConflictDoNothing({ target: siteSettings.key });

	// 3. Exact 15 Service Categories (with per-category Hero cover & curated gallery media)
	const categoryMediaPool = [
		"/images/hero-luxury-bright.jpg",
		"/images/story-wedding.jpg",
		"/images/editorial-cake-bright.jpg",
		"/images/story-corporate.jpg",
		"/images/story-studio.jpg",
	] as const;

	for (const cat of DEFAULT_SERVICE_CATEGORIES) {
		const heroImg =
			categoryMediaPool[(cat.displayOrder - 1) % categoryMediaPool.length] ??
			"/images/hero-luxury-bright.jpg";
		const galleryMedia = [0, 1, 2].map((offset) => {
			const url =
				categoryMediaPool[
					(cat.displayOrder - 1 + offset) % categoryMediaPool.length
				] ?? "/images/hero-luxury-bright.jpg";
			return {
				id: `${cat.slug}-m-${offset + 1}`,
				url,
				alt: `${cat.name} showcase visual ${offset + 1}`,
				caption:
					offset === 0
						? `${cat.name} — featured editorial direction & styling`
						: offset === 1
							? `${cat.name} — bespoke room composition & guest flow`
							: `${cat.name} — artisanal celebration baking & detail work`,
				mediaType: "photo" as const,
			};
		});

		await db
			.insert(serviceCategories)
			.values({
				...cat,
				coverImageUrl: heroImg,
				galleryMediaJson: galleryMedia,
			})
			.onConflictDoNothing({
				target: serviceCategories.slug,
			});

		// Backfill cover & gallery media if previously seeded without them
		await db
			.update(serviceCategories)
			.set({
				coverImageUrl: heroImg,
				galleryMediaJson: galleryMedia,
			})
			.where(eq(serviceCategories.slug, cat.slug));
	}

	const allCategories = await db.select().from(serviceCategories);
	const categoryIdBySlug = new Map(allCategories.map((c) => [c.slug, c.id]));

	// 4. CMS Pages + Initial Published Revision v1
	for (const page of DEFAULT_CMS_PAGES) {
		const [existing] = await db
			.select()
			.from(cmsPages)
			.where(eq(cmsPages.slug, page.slug));
		if (!existing) {
			const [inserted] = await db
				.insert(cmsPages)
				.values({
					slug: page.slug,
					title: page.title,
					seoTitle: page.seoTitle,
					seoDescription: page.seoDescription,
					status: "published",
					draftSectionsJson: [...page.sections],
					publishedSectionsJson: [...page.sections],
					currentRevision: 1,
					publishedRevision: 1,
					publishedAt: new Date(),
				})
				.returning();

			if (inserted) {
				await db.insert(cmsPageRevisions).values({
					pageId: inserted.id,
					revisionNumber: 1,
					title: page.title,
					seoTitle: page.seoTitle,
					seoDescription: page.seoDescription,
					sectionsJson: [...page.sections],
					changeNote: "Initial seeded published shell",
				});
			}
		}
	}

	// 5. Portfolio Works + Category Links
	for (const work of DEFAULT_WORKS) {
		const [existing] = await db
			.select()
			.from(works)
			.where(eq(works.slug, work.slug));
		let workId = existing?.id;

		if (!workId) {
			const [inserted] = await db
				.insert(works)
				.values({
					slug: work.slug,
					title: work.title,
					summary: work.summary,
					editorialBody: work.editorialBody,
					coverImageUrl: work.coverImageUrl,
					coverImageAlt: work.coverImageAlt,
					mediaItemsJson: [...work.mediaItems],
					isFeatured: work.isFeatured,
					isPublished: true,
					displayOrder: work.displayOrder,
				})
				.returning();
			workId = inserted?.id;
		}

		if (workId) {
			for (const catSlug of work.categorySlugs) {
				const catId = categoryIdBySlug.get(catSlug);
				if (catId) {
					await db
						.insert(workCategoryLinks)
						.values({ workId, categoryId: catId })
						.onConflictDoNothing();
				}
			}
		}
	}

	// 6. FAQs (idempotent by question)
	const existingFaqs = await db.select().from(faqs);
	const existingQuestions = new Set(existingFaqs.map((f) => f.question));
	for (const faq of DEFAULT_FAQS) {
		if (!existingQuestions.has(faq.question)) {
			await db.insert(faqs).values(faq);
		}
	}

	// 7. Legal Policy Shells (unpublished until owner supplies approved text — never fabricated)
	for (const doc of DEFAULT_LEGAL_DOCS) {
		await db
			.insert(legalDocuments)
			.values({
				slug: doc.slug,
				title: doc.title,
				version: "1.0",
				bodyMarkdown: "",
				isPublished: false,
			})
			.onConflictDoNothing({ target: legalDocuments.slug });
	}

	console.log(
		`Seeded Nachee Events RBAC, site settings, ${allCategories.length} event categories, CMS pages, works, FAQs, and legal shells.`,
	);
}

const isDirectRun =
	typeof process.argv[1] === "string" &&
	import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
	runSeed()
		.then(() => process.exit(0))
		.catch((err) => {
			console.error("Seed failed:", err);
			process.exit(1);
		});
}
