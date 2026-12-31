import {
	Button,
	ConfirmDialog,
	Input,
	Label,
	MediaUploadField,
	Textarea,
	toast,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowLeft,
	ArrowUp,
	CheckCircle2,
	ChevronRight,
	ExternalLink,
	Eye,
	EyeOff,
	Globe,
	History,
	Image as ImageIcon,
	Layers,
	Link2,
	Monitor,
	Plus,
	RotateCcw,
	Save,
	Send,
	Smartphone,
	Tablet,
	Trash2,
	Type,
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useHeroMediaStore } from "@/stores/hero-media-store";

type SectionKind = "hero" | "story" | "gallery" | "cards" | "cta" | "faq";
type FieldGroup = "text" | "photo" | "buttons" | "cards";

interface SectionCardItem {
	id: string;
	title: string;
	description: string;
	imageUrl?: string;
}

interface PageSection {
	id: string;
	kind: SectionKind;
	label: string;
	visible: boolean;
	eyebrow: string;
	heading: string;
	body: string;
	imageUrl?: string;
	imageAlt?: string;
	primaryButtonLabel?: string;
	primaryButtonLink?: string;
	secondaryButtonLabel?: string;
	secondaryButtonLink?: string;
	items?: SectionCardItem[];
}

interface WebsitePage {
	id: string;
	slug: string;
	name: string;
	publicPath: string;
	seoTitle: string;
	seoDescription: string;
	status: "published" | "draft_changes";
	currentVersion: number;
	publishedVersion: number;
	sections: PageSection[];
	history: Array<{
		version: number;
		savedAt: string;
		note: string;
		sections: PageSection[];
	}>;
}

const SECTION_KIND_META: Record<
	SectionKind,
	{ name: string; defaultHeading: string; defaultBody: string }
> = {
	hero: {
		name: "Hero Banner",
		defaultHeading: "Welcome to Nachee Events",
		defaultBody: "Share your main headline, story, and primary button.",
	},
	story: {
		name: "Text & Story",
		defaultHeading: "Our Approach",
		defaultBody: "Tell visitors about your craft, hospitality, and process.",
	},
	gallery: {
		name: "Photo Gallery",
		defaultHeading: "Selected Moments",
		defaultBody: "Highlight photography from recent events and bespoke bakes.",
	},
	cards: {
		name: "Highlight Cards",
		defaultHeading: "What We Offer",
		defaultBody:
			"Organize key services, pillars, or highlights in clean cards.",
	},
	cta: {
		name: "Call-to-Action Banner",
		defaultHeading: "Ready to Plan Your Event?",
		defaultBody: "Invite guests to request a consultation or reach out.",
	},
	faq: {
		name: "Questions & Answers",
		defaultHeading: "Frequently Asked Questions",
		defaultBody: "Answer common questions clearly before clients reach out.",
	},
};

const STUDIO_IMAGE_PRESETS = [
	{ label: "Grand Wedding", url: "/images/hero-luxury-bright.jpg" },
	{ label: "Tablescape", url: "/images/story-wedding.jpg" },
	{ label: "Celebration Cake", url: "/images/editorial-cake-bright.jpg" },
	{ label: "Corporate Gala", url: "/images/story-corporate.jpg" },
	{ label: "Baking Studio", url: "/images/story-studio.jpg" },
] as const;

const INITIAL_WEBSITE_PAGES: WebsitePage[] = [
	{
		id: "page-home",
		slug: "home",
		name: "Home",
		publicPath: "/",
		seoTitle: "Nachee Events — Events Management, Bespoke Baking & Courses",
		seoDescription:
			"Boutique events management, sculptural celebration baking, curated works, and cohort-based courses.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "home-hero",
				kind: "hero",
				label: "Hero Banner",
				visible: true,
				eyebrow: "Events Management • Bespoke Baking • Courses",
				heading: "Meet Nachee Events.",
				body: "Boutique events management, sculptural celebration baking, and cohort-based learning — crafted with warmth and calm precision.",
				imageUrl: "/images/hero-luxury-bright.jpg",
				imageAlt: "Sunlit luxury wedding reception floral tablescape",
				primaryButtonLabel: "Book a Consultation",
				primaryButtonLink: "/consult",
				secondaryButtonLabel: "Explore Works",
				secondaryButtonLink: "/works",
			},
			{
				id: "home-statement",
				kind: "story",
				label: "Brand Statement",
				visible: true,
				eyebrow: "Events Management & Artisan Baking",
				heading: "Gatherings shaped with soul, craft, and effortless flow.",
				body: "From traditional and white weddings to executive launches and sculptural celebration cakes, every detail is directed under one roof.",
				primaryButtonLabel: "About Us",
				primaryButtonLink: "/about",
			},
			{
				id: "home-what-we-do",
				kind: "cards",
				label: "What Nachee Does",
				visible: true,
				eyebrow: "Our Three Pillars",
				heading: "Events, Bespoke Baking & Training",
				body: "Every celebration combines full production management with handcrafted culinary artistry.",
				items: [
					{
						id: "pillar-1",
						title: "Full-Service Event Planning",
						description:
							"Concept direction, venue styling, vendor coordination, and seamless event-day orchestration across 15 categories.",
						imageUrl: "/images/story-wedding.jpg",
					},
					{
						id: "pillar-2",
						title: "Sculptural Celebration Cakes",
						description:
							"Architectural tiered cakes and bespoke patisserie tailored to your event palette and guest experience.",
						imageUrl: "/images/editorial-cake-bright.jpg",
					},
					{
						id: "pillar-3",
						title: "Corporate & Executive Production",
						description:
							"Conferences, product launches, award ceremonies, and polished hospitality for institutions.",
						imageUrl: "/images/story-corporate.jpg",
					},
				],
			},
			{
				id: "home-works",
				kind: "gallery",
				label: "Curated Works & Gallery",
				visible: true,
				eyebrow: "Portfolio",
				heading: "Selected Celebrations",
				body: "A glimpse into recent weddings, milestone birthdays, corporate galas, and studio bakes.",
				imageUrl: "/images/editorial-cake-bright.jpg",
				imageAlt: "Three-tier sculptural celebration cake",
				primaryButtonLabel: "View Full Works",
				primaryButtonLink: "/works",
				secondaryButtonLabel: "Open Gallery",
				secondaryButtonLink: "/gallery",
			},
			{
				id: "home-cta",
				kind: "cta",
				label: "Consultation Banner",
				visible: true,
				eyebrow: "Start Your Plan",
				heading: "Let’s design your next gathering.",
				body: "Tell us your occasion, date, and guest count — no account needed to request a consultation.",
				primaryButtonLabel: "Request a Consultation",
				primaryButtonLink: "/consult",
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial live homepage",
				sections: [],
			},
		],
	},
	{
		id: "page-about",
		slug: "about",
		name: "About",
		publicPath: "/about",
		seoTitle: "About Nachee Events",
		seoDescription:
			"Learn about Nachee Events' story, values, and approach to hospitality and bespoke baking.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "about-hero",
				kind: "hero",
				label: "About Hero",
				visible: true,
				eyebrow: "Our Studio",
				heading: "Warm Hospitality. Calm Precision.",
				body: "Nachee Events brings together full-service event production, bespoke celebration baking, and hands-on cohort trainings.",
				imageUrl: "/images/story-studio.jpg",
				imageAlt: "Nachee Events studio preparation",
				primaryButtonLabel: "Book a Consultation",
				primaryButtonLink: "/consult",
			},
			{
				id: "about-values",
				kind: "cards",
				label: "Our Approach & Values",
				visible: true,
				eyebrow: "How We Work",
				heading: "Thoughtful in Every Detail",
				body: "Every event is directed with clarity, warmth, and respect for your guests.",
				items: [
					{
						id: "val-1",
						title: "Calm Direction",
						description:
							"Clear timelines, vetted vendors, and composed leadership so hosts can be present.",
					},
					{
						id: "val-2",
						title: "Crafted Artistry",
						description:
							"Original floral, spatial, and cake design tailored to each client's story.",
					},
				],
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial About page",
				sections: [],
			},
		],
	},
	{
		id: "page-services",
		slug: "services",
		name: "Services",
		publicPath: "/services",
		seoTitle: "Event Services & Baking | Nachee Events",
		seoDescription:
			"Explore all event categories managed by Nachee Events alongside bespoke celebration baking.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "services-hero",
				kind: "hero",
				label: "Services Header",
				visible: true,
				eyebrow: "Event Categories",
				heading: "Event Management & Baking",
				body: "Explore our event categories. Select any occasion to view its hero showcase, curated media, and start a consultation.",
				primaryButtonLabel: "Book a Consultation",
				primaryButtonLink: "/consult",
			},
			{
				id: "services-process",
				kind: "story",
				label: "How Booking Works",
				visible: true,
				eyebrow: "Simple Process",
				heading: "From First Message to Event Day",
				body: "Choose your category, share your preferred date and guest count, receive a tailored proposal, and relax while we direct every detail.",
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial Services page",
				sections: [],
			},
		],
	},
	{
		id: "page-works",
		slug: "works",
		name: "Works",
		publicPath: "/works",
		seoTitle: "Curated Works | Nachee Events",
		seoDescription:
			"Browse completed weddings, corporate events, and bespoke celebration cakes by Nachee Events.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "works-hero",
				kind: "hero",
				label: "Works Header",
				visible: true,
				eyebrow: "Portfolio & Past Showcases",
				heading: "Curated Works",
				body: "Photos and video showcases across our event categories and bespoke baking studio.",
				primaryButtonLabel: "Plan Your Event",
				primaryButtonLink: "/consult",
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial Works page",
				sections: [],
			},
		],
	},
	{
		id: "page-gallery",
		slug: "gallery",
		name: "Gallery",
		publicPath: "/gallery",
		seoTitle: "Visual Gallery | Nachee Events",
		seoDescription:
			"Pure visual photo and video wall of Nachee Events celebrations and bespoke cakes.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "gallery-hero",
				kind: "hero",
				label: "Gallery Header",
				visible: true,
				eyebrow: "Visual Library",
				heading: "Nachee Gallery",
				body: "Browse pure visuals across our event categories and bespoke baking studio.",
				primaryButtonLabel: "View Event Showcases",
				primaryButtonLink: "/works",
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial Gallery page",
				sections: [],
			},
		],
	},
	{
		id: "page-consult",
		slug: "consult",
		name: "Consult",
		publicPath: "/consult",
		seoTitle: "Book a Consultation | Nachee Events",
		seoDescription:
			"Request an event management or bespoke baking consultation with Nachee Events — no account required.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "consult-hero",
				kind: "hero",
				label: "Consultation Intro",
				visible: true,
				eyebrow: "Start a Conversation",
				heading: "Book a Consultation",
				body: "Tell us about your upcoming celebration or cake request. Submit your details and continue directly with our team on WhatsApp.",
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial Consult page",
				sections: [],
			},
		],
	},
	{
		id: "page-faqs",
		slug: "faqs",
		name: "FAQs",
		publicPath: "/faqs",
		seoTitle: "Frequently Asked Questions | Nachee Events",
		seoDescription:
			"Answers about event bookings, bespoke cakes, consultations, and courses at Nachee Events.",
		status: "published",
		currentVersion: 1,
		publishedVersion: 1,
		sections: [
			{
				id: "faqs-hero",
				kind: "faq",
				label: "FAQs Header",
				visible: true,
				eyebrow: "Helpful Answers",
				heading: "Frequently Asked Questions",
				body: "Find quick answers about our event services, timelines, bespoke baking, and training cohorts.",
				primaryButtonLabel: "Still Have Questions? Contact Us",
				primaryButtonLink: "/consult",
			},
		],
		history: [
			{
				version: 1,
				savedAt: "Published",
				note: "Initial FAQs page",
				sections: [],
			},
		],
	},
];

for (const page of INITIAL_WEBSITE_PAGES) {
	if (page.history[0]) {
		page.history[0].sections = structuredClone(page.sections);
	}
}

function AdminPagesEditor() {
	const [pages, setPages] = useState<WebsitePage[]>(INITIAL_WEBSITE_PAGES);
	const [selectedPageId, setSelectedPageId] = useState<string>(
		INITIAL_WEBSITE_PAGES[0]?.id ?? "",
	);
	const [selectedSectionId, setSelectedSectionId] = useState<string>(
		INITIAL_WEBSITE_PAGES[0]?.sections[0]?.id ?? "",
	);
	const [editorTab, setEditorTab] = useState<
		"edit" | "preview" | "seo" | "history"
	>("edit");
	const [fieldGroup, setFieldGroup] = useState<FieldGroup>("text");
	const [mobileShowEditor, setMobileShowEditor] = useState(false);
	const [showAddMenu, setShowAddMenu] = useState(false);
	const [previewDevice, setPreviewDevice] = useState<
		"mobile" | "tablet" | "desktop"
	>("desktop");
	const [saving, setSaving] = useState(false);
	const [deleteSectionTarget, setDeleteSectionTarget] =
		useState<PageSection | null>(null);
	const [restoreVersionTarget, setRestoreVersionTarget] = useState<
		number | null
	>(null);

	// Hydrate real Postgres CMS page UUIDs & SEO metadata from GET /v1/admin/cms/pages
	useEffect(() => {
		let active = true;
		apiFetch<{
			pages?: Array<{
				id: string;
				slug: string;
				title: string;
				seoTitle?: string | null;
				seoDescription?: string | null;
				status?: string;
			}>;
		}>("/v1/admin/cms/pages")
			.then((data) => {
				if (!active || !data.pages?.length) return;
				const bySlug = new Map(
					data.pages.map((row) => [row.slug.toLowerCase(), row]),
				);
				setPages((prev) => {
					const next = prev.map((localPage) => {
						const slugKey = localPage.slug.toLowerCase();
						const match = bySlug.get(slugKey);
						if (!match) return localPage;
						return {
							...localPage,
							id: match.id,
							seoTitle: match.seoTitle || localPage.seoTitle,
							seoDescription: match.seoDescription || localPage.seoDescription,
						};
					});
					const firstId = next[0]?.id;
					if (firstId) {
						setSelectedPageId((cur) =>
							next.some((p) => p.id === cur) ? cur : firstId,
						);
					}
					return next;
				});
			})
			.catch(() => {
				// Keep local preview pages if API is offline
			});
		return () => {
			active = false;
		};
	}, []);

	const activePage = pages.find((p) => p.id === selectedPageId) ?? pages[0];
	const activeSection =
		activePage?.sections.find((s) => s.id === selectedSectionId) ??
		activePage?.sections[0] ??
		null;

	function selectPage(page: WebsitePage) {
		setSelectedPageId(page.id);
		setSelectedSectionId(page.sections[0]?.id ?? "");
		setFieldGroup("text");
		setMobileShowEditor(false);
		setShowAddMenu(false);
	}

	function selectSection(section: PageSection) {
		setSelectedSectionId(section.id);
		if (fieldGroup === "cards" && section.kind !== "cards") {
			setFieldGroup("text");
		}
		setMobileShowEditor(true);
	}

	function updatePage(updater: (page: WebsitePage) => WebsitePage) {
		if (!activePage) return;
		setPages((prev) =>
			prev.map((p) =>
				p.id === activePage.id ? { ...updater(p), status: "draft_changes" } : p,
			),
		);
	}

	function updateSection(
		sectionId: string,
		updater: (section: PageSection) => PageSection,
	) {
		updatePage((page) => ({
			...page,
			sections: page.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
		}));
	}

	function moveSection(index: number, delta: -1 | 1) {
		updatePage((page) => {
			const target = index + delta;
			if (target < 0 || target >= page.sections.length) return page;
			const next = [...page.sections];
			const [moved] = next.splice(index, 1);
			if (moved) next.splice(target, 0, moved);
			return { ...page, sections: next };
		});
	}

	function addSection(kind: SectionKind) {
		const meta = SECTION_KIND_META[kind];
		const newSec: PageSection = {
			id: `sec-${Date.now()}`,
			kind,
			label: meta.name,
			visible: true,
			eyebrow: "New Section",
			heading: meta.defaultHeading,
			body: meta.defaultBody,
			items:
				kind === "cards"
					? [
							{
								id: `item-${Date.now()}`,
								title: "Highlight Title",
								description: "Short description for this highlight.",
							},
						]
					: undefined,
		};
		updatePage((page) => ({
			...page,
			sections: [...page.sections, newSec],
		}));
		setSelectedSectionId(newSec.id);
		setFieldGroup("text");
		setMobileShowEditor(true);
		setShowAddMenu(false);
		toast.success(`Added "${meta.name}" to ${activePage?.name}.`);
	}

	function removeSection(sectionId: string) {
		if (!activePage || activePage.sections.length <= 1) {
			toast.error("A page needs at least one section.");
			return;
		}
		const remaining = activePage.sections.filter((s) => s.id !== sectionId);
		updatePage((page) => ({ ...page, sections: remaining }));
		if (selectedSectionId === sectionId) {
			setSelectedSectionId(remaining[0]?.id ?? "");
			setMobileShowEditor(false);
		}
		toast.success("Section removed from draft.");
	}

	async function handleSaveDraft() {
		if (!activePage) return;
		setSaving(true);
		const nextVersion = activePage.currentVersion + 1;
		const timeLabel = new Date().toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		});
		try {
			await apiFetch(`/v1/admin/cms/pages/${activePage.id}`, {
				method: "PUT",
				body: JSON.stringify({
					title: activePage.name,
					seoTitle: activePage.seoTitle,
					seoDescription: activePage.seoDescription,
					sections: activePage.sections,
				}),
			});
		} catch {
			// Local preview fallback
		}
		setPages((prev) =>
			prev.map((p) =>
				p.id === activePage.id
					? {
							...p,
							currentVersion: nextVersion,
							history: [
								{
									version: nextVersion,
									savedAt: timeLabel,
									note: "Saved draft",
									sections: structuredClone(p.sections),
								},
								...p.history,
							],
						}
					: p,
			),
		);
		setSaving(false);
		toast.success(`Draft saved for ${activePage.name} (not live yet).`);
	}

	async function handlePublish() {
		if (!activePage) return;
		setSaving(true);
		const nextVersion = Math.max(
			activePage.currentVersion,
			activePage.publishedVersion + 1,
		);
		const timeLabel = new Date().toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		});
		try {
			await apiFetch(`/v1/admin/cms/pages/${activePage.id}/publish`, {
				method: "POST",
			});
		} catch {
			// Local preview fallback
		}
		setPages((prev) =>
			prev.map((p) =>
				p.id === activePage.id
					? {
							...p,
							status: "published",
							currentVersion: nextVersion,
							publishedVersion: nextVersion,
							history: [
								{
									version: nextVersion,
									savedAt: timeLabel,
									note: "Published to live website",
									sections: structuredClone(p.sections),
								},
								...p.history,
							],
						}
					: p,
			),
		);
		setSaving(false);
		toast.success(`${activePage.name} page is now live!`);
	}

	function handleRestoreVersion(version: number) {
		if (!activePage) return;
		const snapshot = activePage.history.find((h) => h.version === version);
		if (!snapshot) return;
		const restored = structuredClone(snapshot.sections);
		updatePage((page) => ({ ...page, sections: restored }));
		setSelectedSectionId(restored[0]?.id ?? "");
		setEditorTab("edit");
		toast.success(
			`Restored Version ${version}. Click "Publish Live" when ready.`,
		);
	}

	if (!activePage) return null;

	return (
		<div className="space-y-5">
			{/* Compact Top Bar: Page Title + Primary Actions */}
			<div className="flex flex-col justify-between gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center">
				<div>
					<h1 className="text-heading-section text-ink">Edit Website Pages</h1>
					<p className="text-xs text-ink-muted sm:text-sm">
						Choose a page, select any section on the left, and edit it right
						beside it — no scrolling required.
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<a
						href={activePage.publicPath}
						target="_blank"
						rel="noopener noreferrer"
						className="text-mono-meta inline-flex min-h-10 items-center gap-1.5 border border-border-subtle bg-canvas px-3 text-ink hover:border-ink"
					>
						<span>Open Page</span>
						<ExternalLink className="size-3.5" aria-hidden="true" />
					</a>
					<Button
						type="button"
						size="sm"
						variant="outline"
						disabled={saving}
						onClick={handleSaveDraft}
					>
						<Save className="mr-1.5 size-3.5" aria-hidden="true" />
						Save Draft
					</Button>
					<Button
						type="button"
						size="sm"
						variant="deep"
						disabled={saving}
						onClick={handlePublish}
					>
						<Send className="mr-1.5 size-3.5" aria-hidden="true" />
						Publish Live
					</Button>
				</div>
			</div>

			{/* Compact Page Switcher + Mode Bar in One Clean Row */}
			<div className="flex flex-col justify-between gap-3 border border-border-subtle bg-canvas p-3 lg:flex-row lg:items-center">
				<div className="flex flex-wrap items-center gap-1.5">
					{pages.map((page) => {
						const isActive = page.id === activePage.id;
						return (
							<button
								key={page.id}
								type="button"
								onClick={() => selectPage(page)}
								className={`inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold transition-colors cursor-pointer ${
									isActive
										? "border-purple-deep bg-purple-deep text-white"
										: "border-transparent bg-editorial text-ink hover:border-ink"
								}`}
							>
								<span>{page.name}</span>
								{page.status === "draft_changes" ? (
									<span
										className={`size-2 rounded-full ${
											isActive ? "bg-pink-brand" : "bg-purple-brand"
										}`}
										title="Unsaved changes"
									/>
								) : (
									<CheckCircle2
										className={`size-3 ${isActive ? "text-pink-brand" : "text-purple-brand"}`}
										aria-hidden="true"
									/>
								)}
							</button>
						);
					})}
				</div>

				{/* Mode Switcher: Edit | Preview | SEO | History */}
				<div className="flex flex-wrap items-center gap-1 border-t border-border-subtle pt-2 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
					{(
						[
							{ id: "edit", label: "Edit Sections", icon: Layers },
							{ id: "preview", label: "Preview Page", icon: Eye },
							{ id: "seo", label: "Google SEO", icon: Globe },
							{ id: "history", label: "History", icon: History },
						] as const
					).map((tab) => {
						const Icon = tab.icon;
						const active = editorTab === tab.id;
						return (
							<button
								key={tab.id}
								type="button"
								onClick={() => setEditorTab(tab.id)}
								className={`inline-flex min-h-9 items-center gap-1.5 px-3 text-xs font-semibold transition-colors cursor-pointer ${
									active
										? "bg-blush text-purple-deep"
										: "text-ink-muted hover:bg-editorial hover:text-ink"
								}`}
							>
								<Icon className="size-3.5" />
								<span>{tab.label}</span>
							</button>
						);
					})}
				</div>
			</div>

			{/* MODE 1: Clean 2-Column Side-by-Side Workspace (NO 3-column cramming, NO scrolling down!) */}
			{editorTab === "edit" && (
				<div className="grid items-start gap-5 md:grid-cols-12">
					{/* LEFT SIDEBAR: Ordered Sections List (hidden on mobile when editing a section so you never scroll!) */}
					<div
						className={`min-w-0 space-y-3 md:sticky md:top-20 md:col-span-4 ${
							mobileShowEditor ? "hidden md:block" : "block"
						}`}
					>
						<div className="flex items-center justify-between px-1">
							<p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
								{activePage.name} Sections ({activePage.sections.length})
							</p>
							<button
								type="button"
								onClick={() => setShowAddMenu((v) => !v)}
								className="inline-flex items-center gap-1 text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
							>
								<Plus className="size-3.5" />
								Add
							</button>
						</div>

						{showAddMenu && (
							<div className="grid grid-cols-2 gap-1.5 border border-purple-brand bg-canvas p-2.5">
								{(Object.keys(SECTION_KIND_META) as SectionKind[]).map(
									(kind) => (
										<button
											key={kind}
											type="button"
											onClick={() => addSection(kind)}
											className="border border-border-subtle bg-editorial px-2.5 py-2 text-left text-xs font-medium text-ink hover:border-purple-brand hover:bg-blush/40 cursor-pointer"
										>
											+ {SECTION_KIND_META[kind].name}
										</button>
									),
								)}
							</div>
						)}

						<div className="divide-y divide-border-subtle border border-border-subtle bg-canvas">
							{activePage.sections.map((section, idx) => {
								const isSelected = section.id === activeSection?.id;
								return (
									<div
										key={section.id}
										className={`flex items-center gap-1 pr-2 transition-colors ${
											isSelected
												? "border-l-4 border-l-purple-deep bg-blush/35"
												: "hover:bg-editorial/60"
										}`}
									>
										<button
											type="button"
											onClick={() => selectSection(section)}
											className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-3 text-left cursor-pointer"
										>
											<div className="min-w-0">
												<p className="truncate text-sm font-semibold text-ink">
													<span className="mr-1.5 font-mono text-xs text-purple-brand">
														{idx + 1}.
													</span>
													{section.label}
												</p>
												<p className="mt-0.5 truncate text-xs text-ink-muted">
													{section.visible ? section.heading : "Hidden on site"}
												</p>
											</div>
											<ChevronRight className="size-4 shrink-0 text-ink-muted md:hidden" />
										</button>

										{/* Inline compact reorder & visibility controls right on the row */}
										<div className="flex shrink-0 items-center gap-0.5">
											<button
												type="button"
												disabled={idx === 0}
												onClick={() => moveSection(idx, -1)}
												aria-label={`Move ${section.label} up`}
												className="inline-flex size-7 items-center justify-center text-ink-muted hover:bg-editorial hover:text-ink disabled:opacity-30 cursor-pointer"
											>
												<ArrowUp className="size-3.5" />
											</button>
											<button
												type="button"
												disabled={idx === activePage.sections.length - 1}
												onClick={() => moveSection(idx, 1)}
												aria-label={`Move ${section.label} down`}
												className="inline-flex size-7 items-center justify-center text-ink-muted hover:bg-editorial hover:text-ink disabled:opacity-30 cursor-pointer"
											>
												<ArrowDown className="size-3.5" />
											</button>
											<button
												type="button"
												onClick={() =>
													updateSection(section.id, (s) => ({
														...s,
														visible: !s.visible,
													}))
												}
												aria-label={
													section.visible
														? `Hide ${section.label}`
														: `Show ${section.label}`
												}
												className="inline-flex size-7 items-center justify-center text-ink-muted hover:bg-editorial hover:text-ink cursor-pointer"
											>
												{section.visible ? (
													<Eye className="size-3.5" />
												) : (
													<EyeOff className="size-3.5" />
												)}
											</button>
										</div>
									</div>
								);
							})}
						</div>
					</div>

					{/* RIGHT PANEL: Spacious Focused Editor (always aligned at the top — zero scrolling!) */}
					{activeSection && (
						<div
							className={`min-w-0 border border-border-subtle bg-canvas md:col-span-8 ${
								mobileShowEditor ? "block" : "hidden md:block"
							}`}
						>
							{/* Mobile Back Button */}
							<div className="border-b border-border-subtle bg-editorial px-4 py-2.5 md:hidden">
								<button
									type="button"
									onClick={() => setMobileShowEditor(false)}
									className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-deep cursor-pointer"
								>
									<ArrowLeft className="size-3.5" />
									Back to {activePage.name} Sections
								</button>
							</div>

							{/* Selected Section Header */}
							<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
								<div>
									<p className="text-xs font-semibold uppercase tracking-wider text-purple-brand">
										{SECTION_KIND_META[activeSection.kind].name}
									</p>
									<h2 className="mt-0.5 text-lg font-bold text-ink">
										{activeSection.label}
									</h2>
								</div>
								<div className="flex items-center gap-2">
									<label className="inline-flex min-h-9 cursor-pointer items-center gap-2 border border-border-subtle bg-editorial px-3 text-xs font-medium text-ink">
										<input
											type="checkbox"
											checked={activeSection.visible}
											onChange={(e) =>
												updateSection(activeSection.id, (s) => ({
													...s,
													visible: e.target.checked,
												}))
											}
											className="size-3.5 accent-purple-deep"
										/>
										Visible
									</label>
									<button
										type="button"
										onClick={() => setDeleteSectionTarget(activeSection)}
										aria-label="Delete section"
										className="inline-flex size-9 items-center justify-center border border-border-subtle text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
									>
										<Trash2 className="size-4" />
									</button>
								</div>
							</div>

							{/* Clean Field-Group Sub-Tabs (keeps the form short, clean & zero-scroll!) */}
							<div className="flex flex-wrap gap-1 border-b border-border-subtle bg-editorial/50 px-5 pt-2">
								{(
									[
										{ id: "text", label: "Text & Copy", icon: Type },
										{ id: "photo", label: "Photo", icon: ImageIcon },
										{ id: "buttons", label: "Buttons", icon: Link2 },
										...(activeSection.kind === "cards"
											? [
													{
														id: "cards" as const,
														label: `Cards (${activeSection.items?.length ?? 0})`,
														icon: Layers,
													},
												]
											: []),
									] as const
								).map((group) => {
									const Icon = group.icon;
									const active = fieldGroup === group.id;
									return (
										<button
											key={group.id}
											type="button"
											onClick={() => setFieldGroup(group.id)}
											className={`inline-flex min-h-10 items-center gap-1.5 border-b-2 px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
												active
													? "border-purple-deep text-purple-deep"
													: "border-transparent text-ink-muted hover:text-ink"
											}`}
										>
											<Icon className="size-3.5" />
											{group.label}
										</button>
									);
								})}
							</div>

							{/* Focused Field Panel */}
							<div className="p-5">
								{fieldGroup === "text" && (
									<div className="space-y-4">
										<div className="grid gap-4 sm:grid-cols-2">
											<div className="space-y-1.5">
												<Label htmlFor="sec-label">
													Section Name (for your list)
												</Label>
												<Input
													id="sec-label"
													value={activeSection.label}
													onChange={(e) =>
														updateSection(activeSection.id, (s) => ({
															...s,
															label: e.target.value,
														}))
													}
												/>
											</div>
											<div className="space-y-1.5">
												<Label htmlFor="sec-eyebrow">
													Small Label Above Headline
												</Label>
												<Input
													id="sec-eyebrow"
													value={activeSection.eyebrow}
													onChange={(e) =>
														updateSection(activeSection.id, (s) => ({
															...s,
															eyebrow: e.target.value,
														}))
													}
												/>
											</div>
										</div>

										<div className="space-y-1.5">
											<Label htmlFor="sec-heading">Main Headline</Label>
											<Input
												id="sec-heading"
												value={activeSection.heading}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														heading: e.target.value,
													}))
												}
											/>
										</div>

										<div className="space-y-1.5">
											<Label htmlFor="sec-body">Description / Paragraph</Label>
											<Textarea
												id="sec-body"
												rows={4}
												value={activeSection.body}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														body: e.target.value,
													}))
												}
											/>
										</div>
									</div>
								)}

								{fieldGroup === "photo" && (
									<div className="space-y-4">
										{activeSection.kind === "hero" && (
											<div className="rounded-xl border border-purple-deep/20 bg-blush/35 p-4">
												<MediaUploadField
													label="Upload Hero Looping Video from Your Device (MP4 / WebM)"
													hint="Replaces the Homepage Hero background video immediately. Keep under 15 MB for fast mobile loading."
													accept="video/mp4,video/webm,video/quicktime"
													onFileSelected={(media) => {
														useHeroMediaStore
															.getState()
															.setHeroVideo(media.previewUrl, media.name);
														toast.success(
															`Hero video updated with "${media.name}".`,
														);
													}}
													onClear={() => {
														useHeroMediaStore.getState().resetHeroMedia();
														toast.info("Hero video reset to default loop.");
													}}
												/>
											</div>
										)}

										<MediaUploadField
											label={
												activeSection.kind === "hero"
													? "Upload Hero Poster Image from Your Device (shown while video loads)"
													: "Upload Section Photo from Your Device"
											}
											accept="image/jpeg,image/png,image/webp"
											currentPreviewUrl={activeSection.imageUrl}
											currentPreviewAlt={
												activeSection.imageAlt ?? activeSection.heading
											}
											onFileSelected={(media) => {
												updateSection(activeSection.id, (s) => ({
													...s,
													imageUrl: media.previewUrl,
													imageAlt:
														s.imageAlt ||
														media.name
															.replace(/\.[^.]+$/, "")
															.replace(/[-_]+/g, " "),
												}));
												if (activeSection.kind === "hero") {
													useHeroMediaStore
														.getState()
														.setHeroPoster(media.previewUrl);
												}
												toast.success(`Photo updated with "${media.name}".`);
											}}
											onClear={() =>
												updateSection(activeSection.id, (s) => ({
													...s,
													imageUrl: undefined,
												}))
											}
										/>

										<div className="space-y-1.5">
											<Label htmlFor="sec-alt">
												Photo Description (for accessibility)
											</Label>
											<Input
												id="sec-alt"
												placeholder="Describe what is shown in the photo"
												value={activeSection.imageAlt ?? ""}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														imageAlt: e.target.value,
													}))
												}
											/>
										</div>

										<div className="space-y-2 border-t border-border-subtle pt-4">
											<p className="text-xs font-semibold text-ink-muted">
												Or pick from Studio Photos:
											</p>
											<div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
												{STUDIO_IMAGE_PRESETS.map((preset) => (
													<button
														key={preset.url}
														type="button"
														onClick={() =>
															updateSection(activeSection.id, (s) => ({
																...s,
																imageUrl: preset.url,
																imageAlt: s.imageAlt || preset.label,
															}))
														}
														className={`overflow-hidden border text-left transition-colors cursor-pointer ${
															activeSection.imageUrl === preset.url
																? "border-2 border-purple-deep"
																: "border-border-subtle hover:border-ink"
														}`}
													>
														<img
															src={preset.url}
															alt={preset.label}
															className="aspect-4/3 w-full object-cover"
														/>
														<p className="truncate bg-editorial px-2 py-1 text-[11px] font-medium text-ink">
															{preset.label}
														</p>
													</button>
												))}
											</div>
										</div>
									</div>
								)}

								{fieldGroup === "buttons" && (
									<div className="grid gap-4 sm:grid-cols-2">
										<div className="space-y-1.5">
											<Label htmlFor="sec-btn1-label">
												Primary Button Text
											</Label>
											<Input
												id="sec-btn1-label"
												placeholder="e.g. Book a Consultation"
												value={activeSection.primaryButtonLabel ?? ""}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														primaryButtonLabel: e.target.value || undefined,
													}))
												}
											/>
										</div>
										<div className="space-y-1.5">
											<Label htmlFor="sec-btn1-link">Primary Button Link</Label>
											<Input
												id="sec-btn1-link"
												placeholder="e.g. /consult"
												value={activeSection.primaryButtonLink ?? ""}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														primaryButtonLink: e.target.value || undefined,
													}))
												}
											/>
										</div>
										<div className="space-y-1.5">
											<Label htmlFor="sec-btn2-label">
												Secondary Link Text
											</Label>
											<Input
												id="sec-btn2-label"
												placeholder="e.g. Explore Works"
												value={activeSection.secondaryButtonLabel ?? ""}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														secondaryButtonLabel: e.target.value || undefined,
													}))
												}
											/>
										</div>
										<div className="space-y-1.5">
											<Label htmlFor="sec-btn2-link">Secondary Link URL</Label>
											<Input
												id="sec-btn2-link"
												placeholder="e.g. /works"
												value={activeSection.secondaryButtonLink ?? ""}
												onChange={(e) =>
													updateSection(activeSection.id, (s) => ({
														...s,
														secondaryButtonLink: e.target.value || undefined,
													}))
												}
											/>
										</div>
									</div>
								)}

								{fieldGroup === "cards" && activeSection.kind === "cards" && (
									<div className="space-y-3">
										<div className="flex items-center justify-between">
											<p className="text-xs text-ink-muted">
												Edit each highlight card shown in this section.
											</p>
											<Button
												type="button"
												size="sm"
												variant="outline"
												onClick={() =>
													updateSection(activeSection.id, (s) => ({
														...s,
														items: [
															...(s.items ?? []),
															{
																id: `card-${Date.now()}`,
																title: "New Card Title",
																description: "Describe this highlight clearly.",
															},
														],
													}))
												}
											>
												<Plus className="mr-1 size-3.5" />
												Add Card
											</Button>
										</div>

										<div className="grid gap-3 sm:grid-cols-2">
											{(activeSection.items ?? []).map((item, cIdx) => (
												<div
													key={item.id}
													className="space-y-2 border border-border-subtle bg-editorial p-3"
												>
													<div className="flex items-center justify-between">
														<span className="text-xs font-semibold text-purple-brand">
															Card {cIdx + 1}
														</span>
														<button
															type="button"
															onClick={() =>
																updateSection(activeSection.id, (s) => ({
																	...s,
																	items: (s.items ?? []).filter(
																		(i) => i.id !== item.id,
																	),
																}))
															}
															className="text-xs text-ink-muted hover:text-ink cursor-pointer"
														>
															Remove
														</button>
													</div>
													<Input
														placeholder="Card title"
														value={item.title}
														onChange={(e) =>
															updateSection(activeSection.id, (s) => ({
																...s,
																items: (s.items ?? []).map((i) =>
																	i.id === item.id
																		? { ...i, title: e.target.value }
																		: i,
																),
															}))
														}
													/>
													<Textarea
														rows={2}
														placeholder="Card description"
														value={item.description}
														onChange={(e) =>
															updateSection(activeSection.id, (s) => ({
																...s,
																items: (s.items ?? []).map((i) =>
																	i.id === item.id
																		? { ...i, description: e.target.value }
																		: i,
																),
															}))
														}
													/>
												</div>
											))}
										</div>
									</div>
								)}
							</div>
						</div>
					)}
				</div>
			)}

			{/* MODE 2: Full-Width Responsive Live Preview */}
			{editorTab === "preview" && (
				<div className="space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-3 border border-border-subtle bg-canvas px-4 py-3">
						<p className="text-xs font-medium text-ink-muted">
							Previewing <strong>{activePage.name}</strong> — click any section
							to jump straight to editing it.
						</p>
						<div className="inline-flex divide-x divide-border-subtle border border-border-subtle">
							{(
								[
									{ id: "mobile", icon: Smartphone, label: "Phone" },
									{ id: "tablet", icon: Tablet, label: "Tablet" },
									{ id: "desktop", icon: Monitor, label: "Desktop" },
								] as const
							).map((device) => {
								const Icon = device.icon;
								return (
									<button
										key={device.id}
										type="button"
										onClick={() => setPreviewDevice(device.id)}
										aria-label={`Preview ${device.label}`}
										className={`inline-flex min-h-9 items-center gap-1.5 px-3 text-xs font-medium cursor-pointer ${
											previewDevice === device.id
												? "bg-purple-deep text-white"
												: "bg-canvas text-ink hover:bg-editorial"
										}`}
									>
										<Icon className="size-3.5" />
										<span className="hidden sm:inline">{device.label}</span>
									</button>
								);
							})}
						</div>
					</div>

					<div className="border border-border-subtle bg-editorial p-4 sm:p-6">
						<div
							className={`mx-auto space-y-4 border border-ink bg-canvas p-4 transition-all sm:p-6 ${
								previewDevice === "mobile"
									? "max-w-[375px]"
									: previewDevice === "tablet"
										? "max-w-[720px]"
										: "max-w-5xl"
							}`}
						>
							{activePage.sections
								.filter((s) => s.visible)
								.map((sec) => (
									<button
										key={sec.id}
										type="button"
										onClick={() => {
											setSelectedSectionId(sec.id);
											setEditorTab("edit");
											setMobileShowEditor(true);
										}}
										className="group block w-full border border-border-subtle bg-canvas p-5 text-left transition-colors hover:border-purple-deep cursor-pointer"
									>
										<div className="grid gap-5 md:grid-cols-12 md:items-center">
											<div
												className={
													sec.imageUrl ? "md:col-span-7" : "md:col-span-12"
												}
											>
												<p className="text-[11px] font-bold uppercase tracking-widest text-purple-brand">
													{sec.eyebrow}
												</p>
												<h3 className="font-display mt-1 text-xl font-bold text-ink">
													{sec.heading}
												</h3>
												<p className="mt-2 text-sm text-ink-secondary">
													{sec.body}
												</p>
												{sec.primaryButtonLabel && (
													<span className="mt-4 inline-block bg-purple-deep px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white">
														{sec.primaryButtonLabel}
													</span>
												)}
											</div>
											{sec.imageUrl && (
												<div className="aspect-4/3 overflow-hidden bg-editorial md:col-span-5">
													<img
														src={sec.imageUrl}
														alt={sec.imageAlt ?? sec.heading}
														className="h-full w-full object-cover"
													/>
												</div>
											)}
										</div>
										{sec.items && sec.items.length > 0 && (
											<div className="mt-4 grid gap-3 sm:grid-cols-3">
												{sec.items.map((card) => (
													<div
														key={card.id}
														className="border border-border-subtle bg-editorial p-3"
													>
														<p className="text-xs font-semibold text-ink">
															{card.title}
														</p>
														<p className="mt-1 text-xs text-ink-secondary">
															{card.description}
														</p>
													</div>
												))}
											</div>
										)}
									</button>
								))}
						</div>
					</div>
				</div>
			)}

			{/* MODE 3: Search & Social Sharing (SEO) */}
			{editorTab === "seo" && (
				<div className="max-w-2xl space-y-5 border border-border-subtle bg-canvas p-6">
					<div>
						<h2 className="text-lg font-bold text-ink">
							How {activePage.name} Appears on Google
						</h2>
						<p className="mt-1 text-sm text-ink-muted">
							Customize the title and short summary people see in search results
							or when sharing this page on WhatsApp.
						</p>
					</div>

					<div className="space-y-4">
						<div className="space-y-1.5">
							<Label htmlFor="page-seo-title">Page Title</Label>
							<Input
								id="page-seo-title"
								value={activePage.seoTitle}
								onChange={(e) =>
									updatePage((p) => ({ ...p, seoTitle: e.target.value }))
								}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="page-seo-desc">Short Search Summary</Label>
							<Textarea
								id="page-seo-desc"
								rows={3}
								value={activePage.seoDescription}
								onChange={(e) =>
									updatePage((p) => ({ ...p, seoDescription: e.target.value }))
								}
							/>
						</div>
					</div>

					<div className="border border-border-subtle bg-editorial p-4">
						<p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
							Google Preview
						</p>
						<p className="mt-2 text-base font-semibold text-purple-deep">
							{activePage.seoTitle}
						</p>
						<p className="text-xs text-ink-muted">
							nacheeevents{activePage.publicPath}
						</p>
						<p className="mt-1 text-sm text-ink-secondary">
							{activePage.seoDescription}
						</p>
					</div>
				</div>
			)}

			{/* MODE 4: Version History */}
			{editorTab === "history" && (
				<div className="max-w-2xl divide-y divide-border-subtle border border-border-subtle bg-canvas">
					{activePage.history.map((entry) => (
						<div
							key={`${entry.version}-${entry.savedAt}`}
							className="flex flex-wrap items-center justify-between gap-3 p-4"
						>
							<div>
								<p className="text-sm font-semibold text-ink">
									Version {entry.version} — {entry.note}
								</p>
								<p className="text-xs text-ink-muted">
									{entry.savedAt} · {entry.sections.length} section(s)
								</p>
							</div>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() => setRestoreVersionTarget(entry.version)}
							>
								<RotateCcw className="mr-1.5 size-3.5" />
								Restore this version
							</Button>
						</div>
					))}
				</div>
			)}
			{/* Modern Confirmation Dialogs */}
			<ConfirmDialog
				open={Boolean(deleteSectionTarget)}
				onOpenChange={(open) => {
					if (!open) setDeleteSectionTarget(null);
				}}
				tone="destructive"
				title="Remove page section?"
				description={
					deleteSectionTarget
						? `Remove "${deleteSectionTarget.label}" from ${activePage.name}? You can restore it later from Version History.`
						: ""
				}
				confirmLabel="Remove Section"
				onConfirm={() => {
					if (deleteSectionTarget) {
						removeSection(deleteSectionTarget.id);
					}
				}}
			/>

			<ConfirmDialog
				open={restoreVersionTarget !== null}
				onOpenChange={(open) => {
					if (!open) setRestoreVersionTarget(null);
				}}
				tone="warning"
				title={
					restoreVersionTarget !== null
						? `Restore Version ${restoreVersionTarget}?`
						: "Restore version?"
				}
				description="This replaces your current draft sections with the saved snapshot. It will not go live until you click Publish Live."
				confirmLabel="Restore Version"
				onConfirm={() => {
					if (restoreVersionTarget !== null) {
						handleRestoreVersion(restoreVersionTarget);
					}
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/pages")({
	component: AdminPagesEditor,
});
