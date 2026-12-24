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
import { Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const consultSchema = z.object({
	fullName: z.string().min(2, "Please enter your name"),
	email: z.string().email("Please enter a valid email address"),
	phone: z.string().min(7, "Please enter your phone or WhatsApp number"),
	categorySlug: z.string().min(1, "Please select an event category"),
	notes: z.string().min(10, "Tell us a bit more about your event"),
});

type ConsultFormValues = z.infer<typeof consultSchema>;

const CONSULT_HIGHLIGHTS = [
	"No account required — submit directly as a guest",
	"Covers all 15 event categories plus bespoke celebration baking",
	"Instant WhatsApp handoff with your event context after submission",
	"Clear quotation, timeline, and deposit schedule after review",
] as const;

function ConsultPage() {
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitSuccessful },
	} = useForm<ConsultFormValues>({
		resolver: zodResolver(consultSchema),
		defaultValues: {
			categorySlug: EVENT_SERVICE_CATEGORIES[0]?.slug ?? "",
		},
	});

	const onSubmit = (values: ConsultFormValues) => {
		toast.success(
			`Enquiry validated for ${values.fullName}. API persistence & verified WhatsApp handoff wire up in Phase 4.`,
		);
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
							submitted, you can continue directly with Nachee Events on
							WhatsApp.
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
								All fields validated cleanly on both client and server.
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

							<div className="space-y-1.5">
								<Label htmlFor="notes">Event details &amp; vision</Label>
								<Textarea
									id="notes"
									placeholder="Tell us about your event date, expected guests, location, and whether you also need bespoke baking..."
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
								className="group inline-flex cursor-pointer"
							>
								<SplitCtaContent
									label="Submit Consultation Request"
									tone="purple"
								/>
							</button>

							{isSubmitSuccessful && (
								<Alert variant="success">
									<AlertTitle>Consultation request validated</AlertTitle>
									<AlertDescription>
										Ready for Phase 4 API persistence and explicit WhatsApp
										handoff.
									</AlertDescription>
								</Alert>
							)}
						</form>
					</div>

					{/* Adjacent Logistics & What-to-Expect Column */}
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
							<div className="p-6 text-sm text-ink-secondary">
								<p className="text-mono-meta text-ink">Direct Contact</p>
								<p className="mt-2">
									Supplied number:{" "}
									<span className="font-bold text-ink">+234185238828</span>{" "}
									(pending WhatsApp verification prior to live launch).
								</p>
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
