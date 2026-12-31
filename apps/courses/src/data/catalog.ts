export interface CatalogLesson {
	id: string;
	title: string;
	type: "video" | "reading" | "assignment";
	durationMinutes: number;
	isFreePreview: boolean;
	summary: string;
	previewVideoUrl?: string;
	posterUrl?: string;
	captionsUrl?: string;
}

export interface CatalogModule {
	id: string;
	title: string;
	releaseLabel: string;
	description: string;
	lessons: CatalogLesson[];
}

export interface CatalogCourse {
	id: string;
	cohortSlug: string;
	slug: string;
	title: string;
	subtitle: string;
	track: "Event Management" | "Bespoke Baking" | "Corporate & Galas";
	level: string;
	instructorName: string;
	instructorRole: string;
	image: string;
	summary: string;
	learningOutcomes: string[];
	modules: CatalogModule[];
}

export interface CatalogCohort {
	id: string;
	slug: string;
	name: string;
	track: "Event Management" | "Bespoke Baking" | "Corporate & Galas";
	durationLabel: string;
	startDate: string;
	endDate: string;
	deliveryMode: string;
	feeMinor: number;
	currency: "NGN";
	feeFormatted: string;
	seatsLabel: string;
	image: string;
	description: string;
	highlights: string[];
}

// Fast-loading public preview clip used for Free Preview lessons until studio R2 previews are attached
const DEFAULT_PREVIEW_VIDEO_URL =
	"https://assets.mixkit.co/videos/41645/41645-720.mp4";

export const CATALOG_COHORTS: readonly CatalogCohort[] = [
	{
		id: "coh-spring-2027",
		slug: "spring-2027-luxury-event-direction",
		name: "Spring 2027 Luxury Event Direction Cohort",
		track: "Event Management",
		durationLabel: "8 Weeks",
		startDate: "Feb 15, 2027",
		endDate: "Apr 12, 2027",
		deliveryMode: "Online Live + Recorded",
		feeMinor: 25_000_000,
		currency: "NGN",
		feeFormatted: "₦250,000",
		seatsLabel: "Open Enrollment",
		image: "/images/course-wedding.jpg",
		description:
			"An 8-week cohort combining structured video masterclasses, live studio Q&As, and real-world luxury wedding & event production playbooks.",
		highlights: [
			"2 full courses included with structured modules & lessons",
			"Private 720p HD video lessons with WebVTT captions",
			"Pinned immutable curriculum & downloadable run-of-show templates",
			"Verified Nachee Events completion certificate",
		],
	},
	{
		id: "coh-march-baking",
		slug: "march-2027-bespoke-cake-studio",
		name: "March 2027 Bespoke Cake & Sugar Floristry Cohort",
		track: "Bespoke Baking",
		durationLabel: "6 Weeks",
		startDate: "Mar 08, 2027",
		endDate: "Apr 19, 2027",
		deliveryMode: "Hybrid Studio + Online",
		feeMinor: 18_500_000,
		currency: "NGN",
		feeFormatted: "₦185,000",
		seatsLabel: "Open Enrollment",
		image: "/images/course-baking.jpg",
		description:
			"A 6-week patisserie and sculptural cake engineering cohort led by the Nachee Baking Studio — from multi-tier dowelling to pricing for profit.",
		highlights: [
			"Step-by-step overhead studio camera demonstrations",
			"Tropical-climate structural engineering & safe transport guides",
			"Verified Nachee Events completion certificate",
		],
	},
	{
		id: "coh-corporate-2027",
		slug: "april-2027-corporate-gala-production",
		name: "April 2027 Corporate & Gala Production Cohort",
		track: "Corporate & Galas",
		durationLabel: "6 Weeks",
		startDate: "Apr 20, 2027",
		endDate: "Jun 01, 2027",
		deliveryMode: "Online Live + Recorded",
		feeMinor: 22_000_000,
		currency: "NGN",
		feeFormatted: "₦220,000",
		seatsLabel: "Open Enrollment",
		image: "/images/course-corporate.jpg",
		description:
			"Master executive conferences, product launches, and high-touch corporate galas — from client scoping and sponsor staging to seamless show-calling.",
		highlights: [
			"Real corporate production budgets & vendor checklists",
			"Executive hospitality & guest registration systems",
			"Verified Nachee Events completion certificate",
		],
	},
];

export const CATALOG_COURSES: readonly CatalogCourse[] = [
	{
		id: "crs-1",
		cohortSlug: "spring-2027-luxury-event-direction",
		slug: "luxury-wedding-planning-mastery",
		title: "Luxury Wedding Planning & Event Direction",
		subtitle:
			"From first client consultation to flawless wedding-day execution",
		track: "Event Management",
		level: "Intermediate",
		instructorName: "Nachee Events Lead Director",
		instructorRole: "Creative Director & Principal Planner",
		image: "/images/course-wedding.jpg",
		summary:
			"End-to-end cohort curriculum covering client discovery, vendor orchestration, run-of-show precision, and luxury floral production.",
		learningOutcomes: [
			"Design high-converting client consultation & discovery frameworks",
			"Build accurate production budgets, vendor contracts, and deposit schedules",
			"Direct multi-vendor wedding timelines with calm, zero-error precision",
		],
		modules: [
			{
				id: "m-1",
				title: "Module 1: Discovery, Scope & Client Proposals",
				releaseLabel: "Week 1",
				description:
					"Establish clear client expectations, pricing structures, and luxury hospitality standards.",
				lessons: [
					{
						id: "l-1",
						title: "Consultation Architecture & Client Briefing",
						type: "video",
						durationMinutes: 18,
						isFreePreview: true,
						summary:
							"How to lead warm, structured client consultations, define scope boundaries, and transition smoothly into an itemized proposal.",
						previewVideoUrl: DEFAULT_PREVIEW_VIDEO_URL,
					},
					{
						id: "l-2",
						title: "Pricing, Margins & Deposit Schedules",
						type: "video",
						durationMinutes: 24,
						isFreePreview: false,
						summary:
							"Structuring transparent itemized quotations, deposit milestones, and clear refund/reschedule terms.",
					},
				],
			},
			{
				id: "m-2",
				title: "Module 2: Event-Day Direction & Vendor Flow",
				releaseLabel: "Week 2",
				description:
					"Command the venue floor with master schedules, cue sheets, and contingency protocols.",
				lessons: [
					{
						id: "l-3",
						title: "Building Master Run-of-Show Timelines",
						type: "video",
						durationMinutes: 22,
						isFreePreview: false,
						summary:
							"Directing florists, bakers, lighting, and hospitality teams with calm precision on event day.",
					},
					{
						id: "l-4",
						title: "Practical Assignment: 300-Guest Production Sheet",
						type: "assignment",
						durationMinutes: 30,
						isFreePreview: false,
						summary:
							"Build a complete venue load-in, ceremony cue, and reception production sheet for a 300-guest luxury wedding.",
					},
				],
			},
		],
	},
	{
		id: "crs-1b",
		cohortSlug: "spring-2027-luxury-event-direction",
		slug: "floral-styling-tablescape-architecture",
		title: "Floral Styling & Tablescape Architecture",
		subtitle: "Spatial design, lighting moodboards, and cohesive room styling",
		track: "Event Management",
		level: "All Levels",
		instructorName: "Nachee Design Studio",
		instructorRole: "Spatial & Floral Styling Lead",
		image: "/images/course-wedding.jpg",
		summary:
			"Translate client moodboards into cohesive luxury dining halls, sculptural floral installations, and editorial lighting plans.",
		learningOutcomes: [
			"Create repeatable spatial floorplans and focal-point dining layouts",
			"Balance floral budgets, linen textures, and warm evening lighting",
			"Coordinate decor load-in and room flips without delaying guest seating",
		],
		modules: [
			{
				id: "m-1b-1",
				title: "Module 1: Moodboards & Spatial Flow",
				releaseLabel: "Week 3",
				description:
					"Plan guest sightlines, sweetheart stages, and editorial color palettes.",
				lessons: [
					{
						id: "l-1b-1",
						title: "Editorial Color Palettes & Material Pairing",
						type: "video",
						durationMinutes: 19,
						isFreePreview: true,
						summary:
							"How to pair linens, glassware, florals, and candlelight so every camera angle looks editorial.",
						previewVideoUrl: DEFAULT_PREVIEW_VIDEO_URL,
					},
					{
						id: "l-1b-2",
						title: "Venue Load-In & Decor Turnaround Checklists",
						type: "reading",
						durationMinutes: 15,
						isFreePreview: false,
						summary:
							"Step-by-step staging checklists for managing floral and rigging crews on tight hotel access windows.",
					},
				],
			},
		],
	},
	{
		id: "crs-2",
		cohortSlug: "march-2027-bespoke-cake-studio",
		slug: "sculptural-celebration-cake-craft",
		title: "Sculptural Celebration Cake & Sugar Floristry",
		subtitle:
			"Multi-tier cake engineering, sharp ganache, and delicate sugar florals",
		track: "Bespoke Baking",
		level: "All Levels",
		instructorName: "Nachee Baking Studio",
		instructorRole: "Head Patisserie & Sugar Artist",
		image: "/images/course-baking.jpg",
		summary:
			"Master multi-tier cake engineering, razor-sharp matte fondant finishes, and delicate blush-plum sugar florals built to travel safely.",
		learningOutcomes: [
			"Engineer structurally sound 3-to-5 tier celebration cakes for tropical climates",
			"Achieve crisp, seamless ganache and matte fondant edges",
			"Craft lifelike wired sugar florals and price bespoke cakes profitably",
		],
		modules: [
			{
				id: "m-3",
				title: "Module 1: Internal Structure & Ganache Precision",
				releaseLabel: "Week 1",
				description:
					"Build unshakeable cake foundations and silky chocolate ganache coats.",
				lessons: [
					{
						id: "l-5",
						title: "Dowelling, Center-Rodding & Tier Engineering",
						type: "video",
						durationMinutes: 26,
						isFreePreview: true,
						summary:
							"Learn exact dowel placement, center-rod anchoring, and board stacking for tall celebration tiers.",
						previewVideoUrl: DEFAULT_PREVIEW_VIDEO_URL,
					},
					{
						id: "l-6",
						title: "Matte Fondant Paneling & Safe Venue Transport",
						type: "video",
						durationMinutes: 28,
						isFreePreview: false,
						summary:
							"Paneling techniques for razor-sharp edges and climate-safe delivery to reception venues.",
					},
				],
			},
			{
				id: "m-3b",
				title: "Module 2: Wired Sugar Floristry & Pricing",
				releaseLabel: "Week 2",
				description:
					"Delicate botanical sugar petals and profitable bespoke baking quotes.",
				lessons: [
					{
						id: "l-6b",
						title: "Sculpting & Dusting Blush Sugar Roses",
						type: "video",
						durationMinutes: 31,
						isFreePreview: false,
						summary:
							"Petal-by-petal wiring, vein texturing, and soft matte dusting for natural-looking sugar arrangements.",
					},
				],
			},
		],
	},
	{
		id: "crs-3",
		cohortSlug: "april-2027-corporate-gala-production",
		slug: "corporate-gala-operations",
		title: "Corporate Events, Launches & Gala Operations",
		subtitle:
			"Executive hospitality, sponsor staging, and multi-vendor production",
		track: "Corporate & Galas",
		level: "Intermediate",
		instructorName: "Nachee Production Team",
		instructorRole: "Corporate Operations Leads",
		image: "/images/course-corporate.jpg",
		summary:
			"Executive event production, staging flow, registration logistics, and high-touch corporate hospitality.",
		learningOutcomes: [
			"Scope corporate RFPs and build executive-ready production budgets",
			"Coordinate AV, stage lighting, VIP check-in, and sponsor deliverables",
			"Deliver calm, punctual galas and product launches at scale",
		],
		modules: [
			{
				id: "m-4",
				title: "Module 1: Corporate Proposals & Stage Architecture",
				releaseLabel: "Week 1",
				description:
					"Win corporate briefs and design crisp keynote, AV, and VIP hospitality zones.",
				lessons: [
					{
						id: "l-7",
						title: "Responding to Corporate RFPs & Budget Decks",
						type: "video",
						durationMinutes: 20,
						isFreePreview: true,
						summary:
							"How to structure clear corporate proposals, production fees, and stakeholder sign-off milestones.",
						previewVideoUrl: DEFAULT_PREVIEW_VIDEO_URL,
					},
					{
						id: "l-8",
						title: "Show-Calling, AV Cue Sheets & VIP Check-In",
						type: "video",
						durationMinutes: 25,
						isFreePreview: false,
						summary:
							"Coordinating stage managers, lighting technicians, and rapid VIP accreditation on event night.",
					},
				],
			},
		],
	},
];

export function countLessons(modules: readonly CatalogModule[]): number {
	return modules.reduce((sum, m) => sum + m.lessons.length, 0);
}

export function countCourseRuntimeMinutes(
	modules: readonly CatalogModule[],
): number {
	return modules.reduce(
		(sum, m) => sum + m.lessons.reduce((ls, l) => ls + l.durationMinutes, 0),
		0,
	);
}

export function formatRuntime(modules: readonly CatalogModule[]): string {
	const mins = countCourseRuntimeMinutes(modules);
	const hrs = Math.floor(mins / 60);
	const rem = mins % 60;
	if (hrs === 0) return `${rem}m`;
	return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function pluralize(
	count: number,
	singular: string,
	plural = `${singular}s`,
): string {
	return `${count} ${count === 1 ? singular : plural}`;
}
