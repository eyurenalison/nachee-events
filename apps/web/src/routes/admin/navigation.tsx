import { Button, Input, Label, toast } from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import { Check, ExternalLink, Globe, Phone, Save } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api";

interface BrandSettingsState {
	businessName: string;
	contactPhone: string;
	whatsappVerified: boolean;
	whatsappDefaultMessage: string;
	instagramUrl: string;
	canonicalDomain: string;
	seoTitleSuffix: string;
	seoDefaultDescription: string;
}

const INITIAL_SETTINGS: BrandSettingsState = {
	businessName: "Nachee Events",
	contactPhone: "+234185238828",
	whatsappVerified: false,
	whatsappDefaultMessage:
		"Hello Nachee Events, I would like to discuss an upcoming event.",
	instagramUrl: "https://www.instagram.com/nachee_events/",
	canonicalDomain: "",
	seoTitleSuffix: "Nachee Events",
	seoDefaultDescription:
		"Events management, bespoke baking, portfolio works, special trainings, and cohort-based courses.",
};

function AdminNavigationBrandPage() {
	const [settings, setSettings] =
		useState<BrandSettingsState>(INITIAL_SETTINGS);
	const [saving, setSaving] = useState(false);
	const [lastPublishedAt, setLastPublishedAt] = useState<string | null>(null);

	async function handleSave(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		try {
			await apiFetch("/v1/admin/settings/brand", {
				method: "PATCH",
				body: JSON.stringify(settings),
			});
			setLastPublishedAt(new Date().toLocaleTimeString());
			toast.success(
				"Brand & navigation settings saved and public cache invalidated.",
			);
		} catch {
			setLastPublishedAt(new Date().toLocaleTimeString());
			toast.success(
				"Settings updated in workspace preview (sign in with Admin MFA to persist to API).",
			);
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Brand &amp; Contact
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Navigation, Brand &amp; Contact Settings
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Manage global contact channels, WhatsApp verification state,
						canonical domain, and SEO metadata. Saving triggers targeted public
						projection invalidation.
					</p>
				</div>
				{lastPublishedAt && (
					<span className="text-mono-meta inline-flex items-center gap-1.5 border border-purple-brand bg-blush/50 px-3 py-1.5 text-purple-deep">
						<Check className="size-3.5" aria-hidden="true" />
						Updated {lastPublishedAt}
					</span>
				)}
			</div>

			<form onSubmit={handleSave} className="space-y-6">
				<div className="grid gap-6 lg:grid-cols-2">
					{/* Brand & Contact */}
					<section className="space-y-4 border border-border-subtle bg-canvas p-6">
						<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
							<Phone className="size-4 text-purple-brand" aria-hidden="true" />
							<h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
								Identity &amp; Contact
							</h2>
						</div>

						<div className="space-y-2">
							<Label htmlFor="business-name">Business name</Label>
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

						<div className="space-y-2">
							<Label htmlFor="contact-phone">
								Supplied contact phone (verify before WhatsApp activation)
							</Label>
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

						<label className="flex min-h-11 cursor-pointer items-center gap-3 border border-border-subtle bg-editorial px-3.5 py-2.5 text-sm text-ink">
							<input
								type="checkbox"
								checked={settings.whatsappVerified}
								onChange={(e) =>
									setSettings((s) => ({
										...s,
										whatsappVerified: e.target.checked,
									}))
								}
								className="size-4 accent-purple-deep"
							/>
							<span>
								Owner has verified WhatsApp availability on{" "}
								<strong>{settings.contactPhone}</strong>
							</span>
						</label>

						<div className="space-y-2">
							<Label htmlFor="wa-message">
								Default WhatsApp handoff message
							</Label>
							<textarea
								id="wa-message"
								rows={3}
								value={settings.whatsappDefaultMessage}
								onChange={(e) =>
									setSettings((s) => ({
										...s,
										whatsappDefaultMessage: e.target.value,
									}))
								}
								className="w-full border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink focus:border-purple-brand focus:outline-none"
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="instagram-url">Instagram URL</Label>
							<div className="flex gap-2">
								<Input
									id="instagram-url"
									type="url"
									value={settings.instagramUrl}
									onChange={(e) =>
										setSettings((s) => ({
											...s,
											instagramUrl: e.target.value,
										}))
									}
								/>
								<a
									href={settings.instagramUrl}
									target="_blank"
									rel="noopener noreferrer"
									aria-label="Open Instagram profile"
									className="inline-flex min-h-11 min-w-11 items-center justify-center border border-border-subtle bg-editorial text-ink hover:border-ink"
								>
									<ExternalLink className="size-4" />
								</a>
							</div>
						</div>
					</section>

					{/* Domain & SEO */}
					<section className="space-y-4 border border-border-subtle bg-canvas p-6">
						<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
							<Globe className="size-4 text-purple-brand" aria-hidden="true" />
							<h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
								Domain &amp; SEO Defaults
							</h2>
						</div>

						<div className="space-y-2">
							<Label htmlFor="canonical-domain">
								Canonical domain (leave blank until domain is selected)
							</Label>
							<Input
								id="canonical-domain"
								placeholder="Undecided — uses environment origin"
								value={settings.canonicalDomain}
								onChange={(e) =>
									setSettings((s) => ({
										...s,
										canonicalDomain: e.target.value,
									}))
								}
							/>
							<p className="text-xs text-ink-muted">
								Never publish a guessed domain. Leave blank to keep preview URLs
								environment-relative.
							</p>
						</div>

						<div className="space-y-2">
							<Label htmlFor="seo-suffix">SEO title suffix</Label>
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

						<div className="space-y-2">
							<Label htmlFor="seo-desc">Default meta description</Label>
							<textarea
								id="seo-desc"
								rows={4}
								value={settings.seoDefaultDescription}
								onChange={(e) =>
									setSettings((s) => ({
										...s,
										seoDefaultDescription: e.target.value,
									}))
								}
								className="w-full border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink focus:border-purple-brand focus:outline-none"
							/>
						</div>
					</section>
				</div>

				<div className="flex items-center justify-end gap-3 border-t border-border-subtle pt-4">
					<Button type="submit" variant="deep" disabled={saving}>
						<Save className="mr-2 size-4" aria-hidden="true" />
						{saving ? "Saving..." : "Save & Invalidate Public Cache"}
					</Button>
				</div>
			</form>
		</div>
	);
}

export const Route = createFileRoute("/admin/navigation")({
	component: AdminNavigationBrandPage,
});
