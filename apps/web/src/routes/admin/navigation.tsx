import { BrandLogo, Button, Input, Label, Textarea, toast } from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowUp,
	Check,
	ExternalLink,
	Eye,
	EyeOff,
	Globe,
	Loader2,
	Menu,
	Palette,
	Phone,
	RefreshCw,
	RotateCcw,
	Save,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface NavLinkItem {
	id: string;
	label: string;
	href: string;
	visible: boolean;
}

interface BrandTokens {
	plumDark: string;
	purplePrimary: string;
	blushAccent: string;
	surfaceLight: string;
}

interface BrandSettingsState {
	businessName: string;
	tagline: string;
	contactPhone: string;
	contactEmail: string;
	studioLocation: string;
	whatsappVerified: boolean;
	whatsappDefaultMessage: string;
	instagramUrl: string;
	tiktokUrl: string;
	facebookUrl: string;
	canonicalOrigin: string;
	seoTitleSuffix: string;
	seoDefaultDescription: string;
	primaryCtaLabel: string;
	headerLinks: NavLinkItem[];
	footerLinks: NavLinkItem[];
	brandTokens: BrandTokens;
}

const DEFAULT_BRAND_TOKENS: BrandTokens = {
	plumDark: "#160B24",
	purplePrimary: "#4C1D95",
	blushAccent: "#F7D9E8",
	surfaceLight: "#F5F3F8",
};

const DEFAULT_HEADER_LINKS: NavLinkItem[] = [
	{ id: "nav-services", label: "Services", href: "/services", visible: true },
	{ id: "nav-works", label: "Works", href: "/works", visible: true },
	{ id: "nav-gallery", label: "Gallery", href: "/gallery", visible: true },
	{ id: "nav-courses", label: "Courses", href: "/courses", visible: true },
	{ id: "nav-events", label: "Events", href: "/events", visible: true },
	{ id: "nav-about", label: "About", href: "/about", visible: true },
	{ id: "nav-faqs", label: "FAQs", href: "/faqs", visible: false },
];

const DEFAULT_FOOTER_LINKS: NavLinkItem[] = [
	{
		id: "ft-privacy",
		label: "Privacy Policy",
		href: "/legal/privacy",
		visible: true,
	},
	{
		id: "ft-terms",
		label: "Terms of Service",
		href: "/legal/terms",
		visible: true,
	},
	{
		id: "ft-refund",
		label: "Refund Policy",
		href: "/legal/refunds",
		visible: true,
	},
	{ id: "ft-faqs", label: "FAQs", href: "/faqs", visible: true },
	{
		id: "ft-consult",
		label: "Book a Consultation",
		href: "/consult",
		visible: true,
	},
];

const INITIAL_SETTINGS: BrandSettingsState = {
	businessName: "Nachee Events",
	tagline: "Events Management, Bespoke Baking & Cohort Courses",
	contactPhone: "+234185238828",
	contactEmail: "",
	studioLocation: "",
	whatsappVerified: false,
	whatsappDefaultMessage:
		"Hello Nachee Events, I would like to discuss an upcoming event.",
	instagramUrl: "https://www.instagram.com/nachee_events/",
	tiktokUrl: "",
	facebookUrl: "",
	canonicalOrigin: "",
	seoTitleSuffix: "Nachee Events",
	seoDefaultDescription:
		"Events management, bespoke baking, portfolio works, special trainings, and cohort-based courses.",
	primaryCtaLabel: "Consult",
	headerLinks: DEFAULT_HEADER_LINKS,
	footerLinks: DEFAULT_FOOTER_LINKS,
	brandTokens: DEFAULT_BRAND_TOKENS,
};

interface ApiSettingsResponse {
	settings: {
		businessName?: string;
		tagline?: string;
		contactPhone?: string;
		whatsappVerified?: boolean;
		whatsappDefaultMessage?: string;
		instagramUrl?: string;
		canonicalOrigin?: string | null;
		navigationJson?: {
			primaryCtaLabel?: string;
			headerLinks?: NavLinkItem[];
			footerLinks?: NavLinkItem[];
		};
		brandTokensJson?: Partial<BrandTokens>;
		seoDefaultsJson?: {
			titleSuffix?: string;
			defaultDescription?: string;
			contactEmail?: string;
			studioLocation?: string;
			tiktokUrl?: string;
			facebookUrl?: string;
		};
	} | null;
}

function AdminNavigationBrandPage() {
	const [tab, setTab] = useState<"identity" | "navigation" | "brand">(
		"identity",
	);
	const [settings, setSettings] =
		useState<BrandSettingsState>(INITIAL_SETTINGS);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [lastPublishedAt, setLastPublishedAt] = useState<string | null>(null);

	const loadFromApi = useCallback(async (showToast = false) => {
		setLoading(true);
		try {
			const data = await apiFetch<ApiSettingsResponse>(
				"/v1/admin/cms/settings",
			);
			const s = data.settings;
			if (s) {
				setSettings((prev) => ({
					...prev,
					businessName: s.businessName || prev.businessName,
					tagline: s.tagline || prev.tagline,
					contactPhone: s.contactPhone || prev.contactPhone,
					whatsappVerified: Boolean(s.whatsappVerified),
					whatsappDefaultMessage:
						s.whatsappDefaultMessage || prev.whatsappDefaultMessage,
					instagramUrl: s.instagramUrl || prev.instagramUrl,
					canonicalOrigin: s.canonicalOrigin ?? "",
					primaryCtaLabel:
						s.navigationJson?.primaryCtaLabel || prev.primaryCtaLabel,
					headerLinks:
						Array.isArray(s.navigationJson?.headerLinks) &&
						s.navigationJson.headerLinks.length > 0
							? s.navigationJson.headerLinks
							: prev.headerLinks,
					footerLinks:
						Array.isArray(s.navigationJson?.footerLinks) &&
						s.navigationJson.footerLinks.length > 0
							? s.navigationJson.footerLinks
							: prev.footerLinks,
					brandTokens: {
						...prev.brandTokens,
						...(s.brandTokensJson ?? {}),
					},
					seoTitleSuffix: s.seoDefaultsJson?.titleSuffix || prev.seoTitleSuffix,
					seoDefaultDescription:
						s.seoDefaultsJson?.defaultDescription || prev.seoDefaultDescription,
					contactEmail: s.seoDefaultsJson?.contactEmail ?? prev.contactEmail,
					studioLocation:
						s.seoDefaultsJson?.studioLocation ?? prev.studioLocation,
					tiktokUrl: s.seoDefaultsJson?.tiktokUrl ?? prev.tiktokUrl,
					facebookUrl: s.seoDefaultsJson?.facebookUrl ?? prev.facebookUrl,
				}));
			}
			if (showToast) toast.success("Site settings refreshed from database.");
		} catch {
			if (showToast) toast.info("Showing workspace defaults.");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void loadFromApi(false);
	}, [loadFromApi]);

	function moveNavItem(
		listKey: "headerLinks" | "footerLinks",
		index: number,
		direction: -1 | 1,
	) {
		setSettings((prev) => {
			const list = [...prev[listKey]];
			const target = index + direction;
			if (target < 0 || target >= list.length) return prev;
			const [moved] = list.splice(index, 1);
			if (moved) list.splice(target, 0, moved);
			return { ...prev, [listKey]: list };
		});
	}

	function updateNavItem(
		listKey: "headerLinks" | "footerLinks",
		id: string,
		patch: Partial<NavLinkItem>,
	) {
		setSettings((prev) => ({
			...prev,
			[listKey]: prev[listKey].map((item) =>
				item.id === id ? { ...item, ...patch } : item,
			),
		}));
	}

	async function handleSave(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);

		const cleanOrigin = settings.canonicalOrigin.trim();
		const normalizedOrigin = cleanOrigin
			? /^https?:\/\//i.test(cleanOrigin)
				? cleanOrigin
				: `https://${cleanOrigin}`
			: null;

		try {
			await apiFetch("/v1/admin/cms/settings", {
				method: "PATCH",
				body: JSON.stringify({
					businessName: settings.businessName.trim(),
					tagline: settings.tagline.trim(),
					contactPhone: settings.contactPhone.trim(),
					whatsappVerified: settings.whatsappVerified,
					whatsappDefaultMessage: settings.whatsappDefaultMessage.trim(),
					instagramUrl: settings.instagramUrl.trim(),
					canonicalOrigin: normalizedOrigin,
					navigationJson: {
						primaryCtaLabel: settings.primaryCtaLabel.trim() || "Consult",
						headerLinks: settings.headerLinks,
						footerLinks: settings.footerLinks,
					},
					brandTokensJson: settings.brandTokens,
					seoDefaultsJson: {
						titleSuffix: settings.seoTitleSuffix.trim(),
						defaultDescription: settings.seoDefaultDescription.trim(),
						contactEmail: settings.contactEmail.trim(),
						studioLocation: settings.studioLocation.trim(),
						tiktokUrl: settings.tiktokUrl.trim(),
						facebookUrl: settings.facebookUrl.trim(),
					},
				}),
			});
			setLastPublishedAt(new Date().toLocaleTimeString());
			toast.success(
				"Navigation, brand & site settings saved to database and public cache invalidated.",
			);
		} catch (err) {
			toast.error(
				err instanceof Error
					? err.message
					: "Unable to save settings. Check your inputs and try again.",
			);
		} finally {
			setSaving(false);
		}
	}

	const tabs = [
		{
			id: "identity" as const,
			label: "Identity, Contact & Socials",
			icon: Phone,
		},
		{
			id: "navigation" as const,
			label: "Header & Footer Navigation",
			icon: Menu,
		},
		{ id: "brand" as const, label: "Brand Identity & SEO", icon: Palette },
	];

	return (
		<div className="space-y-6">
			{/* Top Workspace Header */}
			<div className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Global Site Configuration
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Navigation &amp; Brand
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Control your business identity, WhatsApp &amp; social links, header
						&amp; footer menus, brand palette, and SEO metadata.
					</p>
				</div>
				<div className="flex shrink-0 flex-wrap items-center gap-2.5">
					{lastPublishedAt && (
						<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700">
							<Check className="size-3.5" aria-hidden="true" />
							Saved {lastPublishedAt}
						</span>
					)}
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => void loadFromApi(true)}
					>
						<RefreshCw
							className={`mr-1.5 size-3.5 ${loading ? "animate-spin" : ""}`}
						/>
						Refresh
					</Button>
				</div>
			</div>

			{/* 3 Clean Horizontal Tabs */}
			<div className="flex gap-1 overflow-x-auto border-b border-border-subtle">
				{tabs.map((t) => {
					const Icon = t.icon;
					const active = tab === t.id;
					return (
						<button
							key={t.id}
							type="button"
							onClick={() => setTab(t.id)}
							className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors ${
								active
									? "border-purple-deep text-purple-deep"
									: "border-transparent text-ink-muted hover:text-ink"
							}`}
						>
							<Icon className="size-4" />
							<span>{t.label}</span>
						</button>
					);
				})}
			</div>

			{loading ? (
				<div className="flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-canvas p-12 text-sm text-ink-muted">
					<Loader2 className="size-4 animate-spin text-purple-brand" />
					Loading live site settings…
				</div>
			) : (
				<form onSubmit={handleSave} className="space-y-6">
					{/* ================= TAB 1: IDENTITY, CONTACT & SOCIALS ================= */}
					{tab === "identity" && (
						<div className="grid gap-6 lg:grid-cols-2">
							<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
								<div className="border-b border-border-subtle pb-3">
									<h2 className="text-base font-bold text-ink">
										Business Identity &amp; WhatsApp
									</h2>
									<p className="mt-0.5 text-xs text-ink-muted">
										Official contact details used across Consult, Footer, and
										client receipts.
									</p>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="business-name">Business Name</Label>
									<Input
										id="business-name"
										value={settings.businessName}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												businessName: e.target.value,
											}))
										}
										required
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="tagline">Brand Tagline</Label>
									<Input
										id="tagline"
										value={settings.tagline}
										onChange={(e) =>
											setSettings((s) => ({ ...s, tagline: e.target.value }))
										}
									/>
								</div>

								<div className="grid gap-4 sm:grid-cols-2">
									<div className="space-y-1.5">
										<Label htmlFor="contact-phone">Contact Phone</Label>
										<Input
											id="contact-phone"
											value={settings.contactPhone}
											onChange={(e) =>
												setSettings((s) => ({
													...s,
													contactPhone: e.target.value,
												}))
											}
											required
										/>
									</div>
									<div className="space-y-1.5">
										<Label htmlFor="contact-email">Public Email</Label>
										<Input
											id="contact-email"
											type="email"
											value={settings.contactEmail}
											onChange={(e) =>
												setSettings((s) => ({
													...s,
													contactEmail: e.target.value,
												}))
											}
											placeholder="hello@yourdomain.com"
										/>
									</div>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="studio-loc">Studio Location (Optional)</Label>
									<Input
										id="studio-loc"
										value={settings.studioLocation}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												studioLocation: e.target.value,
											}))
										}
										placeholder="e.g. Lagos, Nigeria (Leave blank until approved)"
									/>
								</div>

								<label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border-subtle bg-editorial/50 p-3.5 text-sm text-ink">
									<input
										type="checkbox"
										checked={settings.whatsappVerified}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												whatsappVerified: e.target.checked,
											}))
										}
										className="mt-0.5 size-4 shrink-0 accent-purple-deep"
									/>
									<span>
										WhatsApp availability verified on{" "}
										<strong>{settings.contactPhone}</strong>
									</span>
								</label>

								<div className="space-y-1.5">
									<Label htmlFor="wa-message">
										Default WhatsApp Handoff Message
									</Label>
									<Textarea
										id="wa-message"
										rows={3}
										value={settings.whatsappDefaultMessage}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												whatsappDefaultMessage: e.target.value,
											}))
										}
									/>
								</div>
							</section>

							<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
								<div className="border-b border-border-subtle pb-3">
									<h2 className="text-base font-bold text-ink">
										Social Channels
									</h2>
									<p className="mt-0.5 text-xs text-ink-muted">
										Verified social links displayed in the footer and Consult
										page.
									</p>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="ig-url">Instagram URL</Label>
									<div className="flex gap-2">
										<Input
											id="ig-url"
											type="url"
											value={settings.instagramUrl}
											onChange={(e) =>
												setSettings((s) => ({
													...s,
													instagramUrl: e.target.value,
												}))
											}
										/>
										{settings.instagramUrl && (
											<a
												href={settings.instagramUrl}
												target="_blank"
												rel="noopener noreferrer"
												aria-label="Open Instagram"
												className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:border-purple-deep"
											>
												<ExternalLink className="size-4" />
											</a>
										)}
									</div>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="tiktok-url">TikTok URL (Optional)</Label>
									<Input
										id="tiktok-url"
										type="url"
										value={settings.tiktokUrl}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												tiktokUrl: e.target.value,
											}))
										}
										placeholder="https://www.tiktok.com/@..."
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="fb-url">Facebook URL (Optional)</Label>
									<Input
										id="fb-url"
										type="url"
										value={settings.facebookUrl}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												facebookUrl: e.target.value,
											}))
										}
										placeholder="https://www.facebook.com/..."
									/>
								</div>
							</section>
						</div>
					)}

					{/* ================= TAB 2: HEADER & FOOTER NAVIGATION ================= */}
					{tab === "navigation" && (
						<div className="space-y-6">
							{/* Compact Live Desktop Header Preview */}
							<div className="overflow-hidden rounded-xl border border-border-subtle bg-canvas">
								<div className="border-b border-border-subtle bg-editorial/60 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
									Live Public Header Preview
								</div>
								<div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
									<BrandLogo variant="lockup-dark" />
									<div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-ink">
										{settings.headerLinks
											.filter((l) => l.visible)
											.map((l) => (
												<span key={l.id}>{l.label}</span>
											))}
										<span className="rounded-full bg-purple-deep px-4 py-1.5 text-white">
											{settings.primaryCtaLabel || "Consult"}
										</span>
									</div>
								</div>
							</div>

							<div className="grid gap-6 lg:grid-cols-2">
								{/* Header Links Manager */}
								<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
									<div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3">
										<div>
											<h2 className="text-base font-bold text-ink">
												Header Navigation Links
											</h2>
											<p className="text-xs text-ink-muted">
												Reorder, rename, or hide top-level navigation items.
											</p>
										</div>
									</div>

									<div className="space-y-1.5">
										<Label htmlFor="cta-label">Primary CTA Pill Label</Label>
										<Input
											id="cta-label"
											value={settings.primaryCtaLabel}
											onChange={(e) =>
												setSettings((s) => ({
													...s,
													primaryCtaLabel: e.target.value,
												}))
											}
											placeholder="Consult"
										/>
									</div>

									<div className="space-y-2">
										{settings.headerLinks.map((item, idx) => (
											<div
												key={item.id}
												className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
													item.visible
														? "border-border-subtle bg-canvas"
														: "border-border-subtle/60 bg-editorial/40 opacity-65"
												}`}
											>
												<Input
													value={item.label}
													onChange={(e) =>
														updateNavItem("headerLinks", item.id, {
															label: e.target.value,
														})
													}
													aria-label={`Label for ${item.href}`}
													className="h-9 flex-1 text-sm font-medium"
												/>
												<span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
													{item.href}
												</span>
												<button
													type="button"
													disabled={idx === 0}
													onClick={() => moveNavItem("headerLinks", idx, -1)}
													aria-label="Move link up"
													className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink disabled:opacity-30"
												>
													<ArrowUp className="size-3.5" />
												</button>
												<button
													type="button"
													disabled={idx === settings.headerLinks.length - 1}
													onClick={() => moveNavItem("headerLinks", idx, 1)}
													aria-label="Move link down"
													className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink disabled:opacity-30"
												>
													<ArrowDown className="size-3.5" />
												</button>
												<button
													type="button"
													onClick={() =>
														updateNavItem("headerLinks", item.id, {
															visible: !item.visible,
														})
													}
													aria-label={item.visible ? "Hide link" : "Show link"}
													className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink hover:border-purple-deep"
												>
													{item.visible ? (
														<Eye className="size-3.5 text-purple-brand" />
													) : (
														<EyeOff className="size-3.5 text-ink-muted" />
													)}
												</button>
											</div>
										))}
									</div>
								</section>

								{/* Footer Links Manager */}
								<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
									<div className="border-b border-border-subtle pb-3">
										<h2 className="text-base font-bold text-ink">
											Footer &amp; Legal Links
										</h2>
										<p className="text-xs text-ink-muted">
											Control policy and utility links shown in the site footer.
										</p>
									</div>

									<div className="space-y-2">
										{settings.footerLinks.map((item, idx) => (
											<div
												key={item.id}
												className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
													item.visible
														? "border-border-subtle bg-canvas"
														: "border-border-subtle/60 bg-editorial/40 opacity-65"
												}`}
											>
												<Input
													value={item.label}
													onChange={(e) =>
														updateNavItem("footerLinks", item.id, {
															label: e.target.value,
														})
													}
													aria-label={`Footer label for ${item.href}`}
													className="h-9 flex-1 text-sm font-medium"
												/>
												<span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
													{item.href}
												</span>
												<button
													type="button"
													disabled={idx === 0}
													onClick={() => moveNavItem("footerLinks", idx, -1)}
													aria-label="Move footer link up"
													className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink disabled:opacity-30"
												>
													<ArrowUp className="size-3.5" />
												</button>
												<button
													type="button"
													disabled={idx === settings.footerLinks.length - 1}
													onClick={() => moveNavItem("footerLinks", idx, 1)}
													aria-label="Move footer link down"
													className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink disabled:opacity-30"
												>
													<ArrowDown className="size-3.5" />
												</button>
												<button
													type="button"
													onClick={() =>
														updateNavItem("footerLinks", item.id, {
															visible: !item.visible,
														})
													}
													aria-label={
														item.visible
															? "Hide footer link"
															: "Show footer link"
													}
													className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-ink hover:border-purple-deep"
												>
													{item.visible ? (
														<Eye className="size-3.5 text-purple-brand" />
													) : (
														<EyeOff className="size-3.5 text-ink-muted" />
													)}
												</button>
											</div>
										))}
									</div>
								</section>
							</div>
						</div>
					)}

					{/* ================= TAB 3: BRAND IDENTITY & SEO ================= */}
					{tab === "brand" && (
						<div className="grid gap-6 lg:grid-cols-2">
							{/* Brand Logo & Color Tokens */}
							<section className="space-y-5 rounded-xl border border-border-subtle bg-canvas p-6">
								<div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
									<div>
										<h2 className="text-base font-bold text-ink">
											Brand Logos &amp; Palette Tokens
										</h2>
										<p className="text-xs text-ink-muted">
											White, purple &amp; pink identity · Grenze Gotisch, Nunito
											Sans &amp; Roboto Slab.
										</p>
									</div>
									<Button
										type="button"
										size="sm"
										variant="outline"
										onClick={() =>
											setSettings((s) => ({
												...s,
												brandTokens: DEFAULT_BRAND_TOKENS,
											}))
										}
									>
										<RotateCcw className="mr-1 size-3.5" />
										Reset
									</Button>
								</div>

								{/* Logo Surface Previews */}
								<div className="grid gap-3 sm:grid-cols-2">
									<div
										className="flex flex-col items-center justify-center rounded-xl p-5"
										style={{ backgroundColor: settings.brandTokens.plumDark }}
									>
										<BrandLogo variant="lockup-light" />
										<span className="mt-2 font-mono text-[10px] text-white/60">
											Dark Plum Surface
										</span>
									</div>
									<div
										className="flex flex-col items-center justify-center rounded-xl border border-border-subtle p-5"
										style={{
											backgroundColor: settings.brandTokens.surfaceLight,
										}}
									>
										<BrandLogo variant="lockup-dark" />
										<span className="mt-2 font-mono text-[10px] text-ink-muted">
											Light Editorial Surface
										</span>
									</div>
								</div>

								{/* Editable Color Swatches */}
								<div className="grid gap-3 sm:grid-cols-2">
									{(
										[
											{ key: "plumDark", label: "Deep Plum" },
											{ key: "purplePrimary", label: "Royal Purple" },
											{ key: "blushAccent", label: "Blush Pink" },
											{ key: "surfaceLight", label: "Editorial Alabaster" },
										] as const
									).map((swatch) => (
										<label
											key={swatch.key}
											className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle bg-editorial/30 px-3.5 py-2.5"
										>
											<div>
												<p className="text-xs font-semibold text-ink">
													{swatch.label}
												</p>
												<p className="font-mono text-[11px] uppercase text-ink-muted">
													{settings.brandTokens[swatch.key]}
												</p>
											</div>
											<input
												type="color"
												value={settings.brandTokens[swatch.key]}
												onChange={(e) =>
													setSettings((s) => ({
														...s,
														brandTokens: {
															...s.brandTokens,
															[swatch.key]: e.target.value,
														},
													}))
												}
												className="size-8 cursor-pointer rounded border border-border-subtle bg-transparent"
											/>
										</label>
									))}
								</div>
							</section>

							{/* Canonical Domain & SEO Metadata */}
							<section className="space-y-4 rounded-xl border border-border-subtle bg-canvas p-6">
								<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
									<Globe className="size-4 text-purple-brand" />
									<div>
										<h2 className="text-base font-bold text-ink">
											Domain &amp; SEO Defaults
										</h2>
										<p className="text-xs text-ink-muted">
											Leave canonical domain blank until your custom domain is
											selected.
										</p>
									</div>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="canonical-origin">
										Canonical Domain (Optional)
									</Label>
									<Input
										id="canonical-origin"
										value={settings.canonicalOrigin}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												canonicalOrigin: e.target.value,
											}))
										}
										placeholder="https://nacheeevents.com (leave blank until ready)"
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="seo-suffix">SEO Title Suffix</Label>
									<Input
										id="seo-suffix"
										value={settings.seoTitleSuffix}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												seoTitleSuffix: e.target.value,
											}))
										}
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="seo-desc">Default Meta Description</Label>
									<Textarea
										id="seo-desc"
										rows={3}
										value={settings.seoDefaultDescription}
										onChange={(e) =>
											setSettings((s) => ({
												...s,
												seoDefaultDescription: e.target.value,
											}))
										}
									/>
								</div>

								{/* Live Search Result Snippet Preview */}
								<div className="rounded-xl border border-border-subtle bg-editorial/40 p-4">
									<p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
										Search Engine Preview
									</p>
									<p className="mt-1.5 text-sm font-semibold text-purple-deep">
										{settings.businessName} — {settings.seoTitleSuffix}
									</p>
									<p className="text-xs text-emerald-700">
										{settings.canonicalOrigin ||
											"https://nachee-web.onrender.com"}
									</p>
									<p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
										{settings.seoDefaultDescription}
									</p>
								</div>
							</section>
						</div>
					)}

					{/* Sticky Save Footer */}
					<div className="flex items-center justify-end gap-3 border-t border-border-subtle pt-4">
						<Button type="submit" variant="deep" disabled={saving}>
							<Save className="mr-1.5 size-4" />
							{saving ? "Saving & Publishing…" : "Save & Publish Settings"}
						</Button>
					</div>
				</form>
			)}
		</div>
	);
}

export const Route = createFileRoute("/admin/navigation")({
	component: AdminNavigationBrandPage,
});
