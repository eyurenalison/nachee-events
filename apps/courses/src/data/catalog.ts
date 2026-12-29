export interface CatalogLesson {
	id: string;
	title: string;
	type: "video" | "reading" | "assignment";
	durationMinutes: number;
	isFreePreview: boolean;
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
	feeFormatted: string;
	seatsLabel: string;
	image: string;
	description: string;
	highlights: string[];
}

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
		feeFormatted: "₦250,000",
		seatsLabel: "Unlimited Seats",
		image: "/images/course-wedding.jpg",
		description:
			"An 8-week cohort combining structured video masterclasses, live studio Q&As, and real-world luxury wedding & event production playbooks.",
		highlights: [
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
		feeFormatted: "₦185,000",
		seatsLabel: "Unlimited Seats",
		image: "/images/course-baking.jpg",
		description:
			"A 6-week patisserie and sculptural cake engineering cohort led by the Nachee Baking Studio — from multi-tier dowelling to pricing for profit.",
		highlights: [
			"Step-by-step studio camera demonstrations",
			"Tropical-climate structural engineering & transport guides",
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
		feeFormatted: "₦220,000",
		seatsLabel: "Unlimited Seats",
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
					},
					{
						id: "l-2",
						title: "Pricing, Margins & Deposit Schedules",
						type: "video",
						durationMinutes: 24,
						isFreePreview: false,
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
					},
					{
						id: "l-4",
						title: "Practical Assignment: 300-Guest Production Sheet",
						type: "assignment",
						durationMinutes: 30,
						isFreePreview: false,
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
					},
					{
						id: "l-6",
						title: "Matte Fondant Paneling & Safe Venue Transport",
						type: "video",
						durationMinutes: 28,
						isFreePreview: false,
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
					"Aligning brand objectives with venue capacity, AV cues, and guest flow.",
				lessons: [
					{
						id: "l-7",
						title: "Executive Event Scoping & Budget Architecture",
						type: "video",
						durationMinutes: 20,
						isFreePreview: true,
					},
					{
						id: "l-8",
						title: "Show-Calling & VIP Check-In Operations",
						type: "video",
						durationMinutes: 25,
						isFreePreview: false,
					},
				],
			},
		],
	},
];

export function countLessons(modules: readonly CatalogModule[]): number {
	return modules.reduce((sum, m) => sum + m.lessons.length, 0);
}

export function formatRuntime(modules: readonly CatalogModule[]): string {
	const mins = modules.reduce(
		(sum, m) => sum + m.lessons.reduce((ls, l) => ls + l.durationMinutes, 0),
		0,
	);
	if (mins < 60) return `${mins}m`;
	const h = Math.floor(mins / 60);
	const rem = mins % 60;
	return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

export function pluralize(count: number, singular: string): string {
	return `${count} ${singular}${count === 1 ? "" : "s"}`;
}
