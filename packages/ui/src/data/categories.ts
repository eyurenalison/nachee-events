export type ServiceCategoryGroup =
	| "Milestones & Weddings"
	| "Corporate & Institutions"
	| "Celebrations & Community";

export interface EventServiceCategory {
	id: string;
	order: number;
	name: string;
	slug: string;
	group: ServiceCategoryGroup;
	summary: string;
	active: boolean;
}

/**
 * Exact 15 owner-supplied event service categories from Revised Option B v1.1 (§2.3).
 * Used as data-driven seed/projection contracts until Phase 4 CMS R2 projections are connected.
 */
export const EVENT_SERVICE_CATEGORIES: readonly EventServiceCategory[] = [
	{
		id: "cat-01",
		order: 1,
		name: "Weddings (Traditional & White)",
		slug: "weddings-traditional-and-white",
		group: "Milestones & Weddings",
		summary:
			"Full-service traditional and white wedding planning, coordination, and bespoke cakes.",
		active: true,
	},
	{
		id: "cat-02",
		order: 2,
		name: "Birthday Celebrations",
		slug: "birthday-celebrations",
		group: "Milestones & Weddings",
		summary:
			"Milestone and intimate birthday productions with curated styling and custom cakes.",
		active: true,
	},
	{
		id: "cat-03",
		order: 3,
		name: "Corporate Events",
		slug: "corporate-events",
		group: "Corporate & Institutions",
		summary:
			"Executive retreats, brand dinners, and polished organizational gatherings.",
		active: true,
	},
	{
		id: "cat-04",
		order: 4,
		name: "Church & Religious Events",
		slug: "church-and-religious-events",
		group: "Celebrations & Community",
		summary:
			"Graceful coordination for conventions, thanksgivings, and faith gatherings.",
		active: true,
	},
	{
		id: "cat-05",
		order: 5,
		name: "Conferences & Seminars",
		slug: "conferences-and-seminars",
		group: "Corporate & Institutions",
		summary:
			"Structured conference logistics, guest registration, and hospitality management.",
		active: true,
	},
	{
		id: "cat-06",
		order: 6,
		name: "Concerts & Festivals",
		slug: "concerts-and-festivals",
		group: "Celebrations & Community",
		summary:
			"High-energy live event operations, staging support, and crowd flow coordination.",
		active: true,
	},
	{
		id: "cat-07",
		order: 7,
		name: "Bridal & Baby Showers",
		slug: "bridal-and-baby-showers",
		group: "Milestones & Weddings",
		summary:
			"Warm, editorial shower styling, dessert tables, and intimate guest experiences.",
		active: true,
	},
	{
		id: "cat-08",
		order: 8,
		name: "Proposals & Engagements",
		slug: "proposals-and-engagements",
		group: "Milestones & Weddings",
		summary:
			"Memorable proposal setups and engagement celebrations tailored to your story.",
		active: true,
	},
	{
		id: "cat-09",
		order: 9,
		name: "Anniversaries",
		slug: "anniversaries",
		group: "Milestones & Weddings",
		summary: "Timeless anniversary dinners and vow-renewal celebrations.",
		active: true,
	},
	{
		id: "cat-10",
		order: 10,
		name: "Graduation Parties",
		slug: "graduation-parties",
		group: "Celebrations & Community",
		summary: "Joyful academic milestone celebrations with family and friends.",
		active: true,
	},
	{
		id: "cat-11",
		order: 11,
		name: "Product Launches",
		slug: "product-launches",
		group: "Corporate & Institutions",
		summary:
			"Media-ready launch experiences designed to spotlight new brands and products.",
		active: true,
	},
	{
		id: "cat-12",
		order: 12,
		name: "Award Ceremonies",
		slug: "award-ceremonies",
		group: "Corporate & Institutions",
		summary:
			"Red-carpet prestige, run-of-show precision, and banquet hospitality.",
		active: true,
	},
	{
		id: "cat-13",
		order: 13,
		name: "Private & Intimate Parties",
		slug: "private-and-intimate-parties",
		group: "Celebrations & Community",
		summary:
			"Bespoke private dining, home celebrations, and curated small-group experiences.",
		active: true,
	},
	{
		id: "cat-14",
		order: 14,
		name: "Cultural & Traditional Events",
		slug: "cultural-and-traditional-events",
		group: "Celebrations & Community",
		summary:
			"Respectful, vibrant productions honoring rich heritage and ceremonial traditions.",
		active: true,
	},
	{
		id: "cat-15",
		order: 15,
		name: "Charity & Fundraising Events",
		slug: "charity-and-fundraising-events",
		group: "Corporate & Institutions",
		summary:
			"Impact-focused galas, donor receptions, and community fundraising programs.",
		active: true,
	},
] as const;

export const SERVICE_CATEGORY_GROUPS: readonly ServiceCategoryGroup[] = [
	"Milestones & Weddings",
	"Corporate & Institutions",
	"Celebrations & Community",
] as const;
