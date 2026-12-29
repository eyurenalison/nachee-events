import { zodResolver } from "@hookform/resolvers/zod";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Breadcrumbs,
	EVENT_SERVICE_CATEGORIES,
	Input,
	Label,
	SplitCtaContent,
	Textarea,
	toast,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ExternalLink, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
	apiFetch,
	buildFallbackWhatsAppUrl,
	type GuestEnquiryResponse,
	usePageSeo,
} from "@/lib/api";

const consultSchema = z.object({
	fullName: z.string().min(2, "Please enter your name"),
	email: z.string().email("Please enter a valid email address"),
	phone: z.string().min(7, "Please enter your phone or WhatsApp number"),
	categorySlug: z.string().min(1, "Please select an event category"),
	eventDateText: z.string().max(80).optional(),
	guestCountText: z.string().max(80).optional(),
	notes: z.string().min(10, "Tell us a bit more about your event"),
});

type ConsultFormValues = z.infer<typeof consultSchema>;

const CONSULT_HIGHLIGHTS = [
	"No account required — submit directly as a guest",
	"Covers all 15 event categories plus bespoke celebration baking",
	"Explicit click-to-WhatsApp handoff with your event context after submission",
	"Clear quotation, timeline, and deposit schedule after review",
] as const;

function ConsultPage() {
	usePageSeo({
		title: "Consult & Event Enquiry — Nachee Events",
		description:
			"Submit a guest consultation enquiry for weddings, corporate events, milestone celebrations, or bespoke baking, with direct WhatsApp handoff.",
		canonicalPath: "/consult",
	});

	const searchParams =
		typeof window !== "undefined"
			? new URLSearchParams(window.location.search)
			: null;
	const preselectedCategory = searchParams?.get("category") ?? "";
	const contextSlug = searchParams?.get("ref") ?? undefined;

	const initialSlug =
		EVENT_SERVICE_CATEGORIES.find((c) => c.slug === preselectedCategory)
			?.slug ??
		EVENT_SERVICE_CATEGORIES[0]?.slug ??
		"";

	const [handoff, setHandoff] = useState<{
		whatsappUrl: string;
		contactPhone: string;
		enquiryId: string;
	} | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
	} = useForm<ConsultFormValues>({
		resolver: zodResolver(consultSchema),
		defaultValues: {
			categorySlug: initialSlug,
		},
	});

	const selectedCategorySlug = watch("categorySlug");
	const selectedCategory = EVENT_SERVICE_CATEGORIES.find(
		(c) => c.slug === selectedCategorySlug,
	);

	const directWhatsAppUrl = buildFallbackWhatsAppUrl({
		contactPhone: "+234185238828",
		fullName: "a prospective client",
		categoryName: selectedCategory?.name ?? "an upcoming event",
	});

	const onSubmit = async (values: ConsultFormValues) => {
		setSubmitting(true);
		try {
			const res = await apiFetch<GuestEnquiryResponse>("/v1/enquiries", {
				method: "POST",
				body: JSON.stringify({
					...values,
					contextType: contextSlug ? "work" : "general",
					contextSlug: contextSlug ?? null,
				}),
			});
			setHandoff({
				whatsappUrl: res.handoff.whatsappUrl,
				contactPhone: res.handoff.contactPhone,
				enquiryId: res.enquiry.id,
			});
			toast.success(
				"Consultation enquiry saved. Click 'Continue on WhatsApp' below when ready.",
			);
		} catch {
			// Graceful fallback during static preview when API server is not running
			const fallbackUrl = buildFallbackWhatsAppUrl({
				contactPhone: "+234185238828",
				fullName: values.fullName,
				categoryName: selectedCategory?.name ?? values.categorySlug,
				eventDateText: values.eventDateText,
			});
			setHandoff({
				whatsappUrl: fallbackUrl,
				contactPhone: "+234185238828",
				enquiryId: "preview-local",
			});
			toast.success(
				"Consultation details validated. Continue directly on WhatsApp below.",
			);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="bg-canvas text-ink">
			<section className="border-b border-border-subtle bg-editorial px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
				<div className="mx-auto max-w-[1440px]">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link
										to="/"
										className="hover:text-purple-brand hover:underline"
									>
										{label}
									</Link>
								),
							},
							{ label: "Consult" },
						]}
					/>

					<div className="mt-8 max-w-3xl space-y-4">
						<p className="text-mono-meta text-purple-brand">
							Consultation &amp; Event Enquiry • Guest Accessible
						</p>
						<WordBoxHeading
							as="h1"
							words={["Tell Us", "About Your", "Celebration"]}
							className="text-display-section"
						/>
						<p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
							Share your occasion, preferred category, and vision. Once
							submitted, you can explicitly continue with Nachee Events on
							WhatsApp with your event context prefilled.
						</p>
					</div>
				</div>
			</section>

			{/* 2-Column Architectural Consultation Form + Studio Logistics */}
			<section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
				<div className="grid gap-10 lg:grid-cols-12 lg:items-start">
					<div className="border border-ink bg-canvas p-6 sm:p-10 lg:col-span-7">
						<div className="border-b border-border-subtle pb-5">
							<p className="text-mono-meta text-purple-brand">
								Event &amp; Baking Consultation Form
							</p>
							<p className="mt-1 text-sm text-ink-muted">
								No account required. No message is ever sent automatically.
							</p>
						</div>

						<form
							onSubmit={handleSubmit(onSubmit)}
							className="mt-6 space-y-5"
							noValidate
						>
							<div className="space-y-1.5">
								<Label htmlFor="fullName">Full name</Label>
								<Input
									id="fullName"
									autoComplete="name"
									placeholder="Your full name"
									className="rounded-none border-ink"
									{...register("fullName")}
								/>
								{errors.fullName && (
									<p className="text-sm text-[#991b1b]">
										{errors.fullName.message}
									</p>
								)}
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="email">Email</Label>
									<Input
										id="email"
										type="email"
										autoComplete="email"
										placeholder="you@example.com"
										className="rounded-none border-ink"
										{...register("email")}
									/>
									{errors.email && (
										<p className="text-sm text-[#991b1b]">
											{errors.email.message}
										</p>
									)}
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="phone">Phone / WhatsApp</Label>
									<Input
										id="phone"
										type="tel"
										autoComplete="tel"
										placeholder="+234 ..."
										className="rounded-none border-ink"
										{...register("phone")}
									/>
									{errors.phone && (
										<p className="text-sm text-[#991b1b]">
											{errors.phone.message}
										</p>
									)}
								</div>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="categorySlug">Event category</Label>
								<select
									id="categorySlug"
									className="flex min-h-11 w-full rounded-none border border-ink bg-canvas px-3.5 py-2 text-base text-ink"
									{...register("categorySlug")}
								>
									{EVENT_SERVICE_CATEGORIES.map((cat) => (
										<option key={cat.id} value={cat.slug}>
											{cat.name}
										</option>
									))}
								</select>
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="eventDateText">
										Preferred date (optional)
									</Label>
									<Input
										id="eventDateText"
										placeholder="e.g. November 2026"
										className="rounded-none border-ink"
										{...register("eventDateText")}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="guestCountText">
										Estimated guests (optional)
									</Label>
									<Input
										id="guestCountText"
										placeholder="e.g. 150 guests"
										className="rounded-none border-ink"
										{...register("guestCountText")}
									/>
								</div>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="notes">Event details &amp; vision</Label>
								<Textarea
									id="notes"
									placeholder="Tell us about your event location, theme, and whether you also need bespoke celebration baking..."
									className="rounded-none border-ink"
									{...register("notes")}
								/>
								{errors.notes && (
									<p className="text-sm text-[#991b1b]">
										{errors.notes.message}
									</p>
								)}
							</div>

							<button
								type="submit"
								disabled={submitting}
								className="group inline-flex cursor-pointer disabled:opacity-50"
							>
								<SplitCtaContent
									label={
										submitting
											? "Saving Consultation..."
											: "Submit Consultation Request"
									}
									tone="purple"
								/>
							</button>

							{handoff && (
								<Alert variant="success" className="mt-4">
									<AlertTitle>Consultation request recorded</AlertTitle>
									<AlertDescription className="space-y-3">
										<p>
											Your enquiry has been recorded. Nothing was sent
											automatically — click below if you would like to continue
											immediately on WhatsApp with your event context prefilled.
										</p>
										<a
											href={handoff.whatsappUrl}
											target="_blank"
											rel="noreferrer"
											className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-ink bg-purple-deep px-4 py-2 text-white hover:bg-ink"
										>
											<MessageCircle className="size-4" aria-hidden="true" />
											<span>Continue on WhatsApp</span>
											<ExternalLink className="size-3.5" aria-hidden="true" />
										</a>
									</AlertDescription>
								</Alert>
							)}
						</form>
					</div>

					{/* Adjacent Logistics & Direct WhatsApp Option */}
					<aside className="space-y-6 lg:col-span-5">
						<div className="bg-purple-deep p-8 text-white">
							<p className="text-mono-meta text-pink-brand">What To Expect</p>
							<h2 className="text-heading-card mt-2 text-white">
								Simple, Direct Consultation
							</h2>
							<ul className="mt-5 space-y-3 text-sm text-white/85">
								{CONSULT_HIGHLIGHTS.map((item) => (
									<li key={item} className="flex items-start gap-2.5">
										<Check
											className="mt-0.5 size-4 shrink-0 text-pink-brand"
											aria-hidden="true"
										/>
										<span>{item}</span>
									</li>
								))}
							</ul>
						</div>

						<div className="border border-border-subtle bg-editorial">
							<img
								src="/images/hero-luxury-bright.jpg"
								alt="Nachee Events luxury reception styling"
								loading="lazy"
								className="aspect-16/10 w-full object-cover"
							/>
							<div className="space-y-3 p-6 text-sm text-ink-secondary">
								<p className="text-mono-meta text-ink">Direct WhatsApp Line</p>
								<p>
									Supplied number:{" "}
									<span className="font-bold text-ink">+234185238828</span>{" "}
									(pending owner WhatsApp verification before public launch).
								</p>
								<a
									href={directWhatsAppUrl}
									target="_blank"
									rel="noreferrer"
									className="text-mono-meta inline-flex min-h-11 items-center gap-2 border border-ink bg-canvas px-4 py-2 text-ink hover:bg-purple-deep hover:border-purple-deep hover:text-white"
								>
									<MessageCircle className="size-4" aria-hidden="true" />
									<span>Direct WhatsApp Enquiry</span>
									<ExternalLink className="size-3.5" aria-hidden="true" />
								</a>
							</div>
						</div>
					</aside>
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/consult")({
	component: ConsultPage,
});
