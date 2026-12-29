import {
	Breadcrumbs,
	Button,
	Input,
	Label,
	StateView,
	Textarea,
	toast,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	Calendar,
	CheckCircle2,
	Download,
	ExternalLink,
	MapPin,
	MessageCircle,
	Users,
} from "lucide-react";
import { useState } from "react";
import {
	CheckoutFlow,
	formatMinorCurrency,
} from "@/components/checkout/checkout-flow";
import { usePageSeo } from "@/lib/api";
import { downloadBrandedReceipt } from "@/lib/branded-documents";
import {
	type EventRegistrationItem,
	useEventsStore,
} from "@/stores/events-store";

function EventDetailPage() {
	const { slug } = Route.useParams();
	const { events, registerGuest } = useEventsStore();
	const event = events.find((e) => e.slug === slug);

	const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
	const [submittedReg, setSubmittedReg] =
		useState<EventRegistrationItem | null>(null);

	usePageSeo({
		title: event
			? `${event.title} | Nachee Events`
			: "Event Not Found | Nachee Events",
		description:
			event?.summary ?? "Register for special events at Nachee Events.",
		canonicalPath: `/events/${slug}`,
	});

	if (event?.status !== "published") {
		return (
			<div className="mx-auto max-w-2xl px-4 py-16">
				<StateView
					variant="empty"
					title="Event not found or closed"
					description="This special event may have ended or is no longer open for registration."
				>
					<Button asChild variant="deep">
						<Link to="/events">Back to All Events</Link>
					</Button>
				</StateView>
			</div>
		);
	}

	const seatsLeft = Math.max(0, event.capacity - event.seatsReserved);
	const whatsappEnquiryUrl = `https://wa.me/234185238828?text=${encodeURIComponent(
		`Hello Nachee Events, I would like to enquire about "${event.title}" (${event.eventDateLabel}).`,
	)}`;

	function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!event) return;

		const guestName = String(answers.full_name ?? "").trim();
		const guestEmail = String(answers.email ?? "").trim();
		const guestPhone = String(answers.phone ?? "").trim();

		if (!guestName || !guestEmail || !guestPhone) {
			toast.error("Please fill in your name, email, and phone number.");
			return;
		}

		const customAnswers: Record<string, string | boolean> = {};
		for (const field of event.formFields) {
			if (
				field.key === "full_name" ||
				field.key === "email" ||
				field.key === "phone"
			) {
				continue;
			}
			const val = answers[field.key];
			if (field.required && !val) {
				toast.error(`Please complete "${field.label}".`);
				return;
			}
			if (val !== undefined && val !== "") {
				customAnswers[field.key] = val;
			}
		}

		const result = registerGuest({
			eventSlug: event.slug,
			guestName,
			guestEmail,
			guestPhone,
			answers: customAnswers,
		});

		if (result.error || !result.registration) {
			toast.error(result.error ?? "Unable to register.");
			return;
		}

		setSubmittedReg(result.registration);
		toast.success(
			event.isFree
				? `You're registered! Ticket ${result.registration.ticketCode} confirmed.`
				: "Seat reserved! Complete payment below to confirm your ticket.",
		);
	}

	return (
		<div className="bg-canvas text-ink">
			{/* Deep Plum Architectural Event Hero */}
			<section className="bg-purple-deep text-white">
				<div className="mx-auto grid max-w-[1440px] lg:grid-cols-12">
					<div className="flex flex-col justify-between px-4 pb-10 pt-8 sm:px-6 lg:col-span-7 lg:px-10 lg:pb-14 lg:pt-12">
						<Breadcrumbs
							items={[
								{
									label: "Home",
									renderLink: (label) => (
										<Link
											to="/"
											className="text-white/75 hover:text-pink-brand"
										>
											{label}
										</Link>
									),
								},
								{
									label: "Events",
									renderLink: (label) => (
										<Link
											to="/events"
											className="text-white/75 hover:text-pink-brand"
										>
											{label}
										</Link>
									),
								},
								{ label: event.title },
							]}
						/>

						<div className="mt-8 space-y-4">
							<div className="flex flex-wrap items-center gap-2">
								<span className="text-mono-meta bg-pink-soft px-2.5 py-1 text-purple-deep">
									{event.isFree
										? "FREE EVENT"
										: formatMinorCurrency(event.priceMinor, event.currency)}
								</span>
								<span className="text-mono-meta border border-white/30 px-2.5 py-1 text-white">
									{event.mode.replace("_", " ")}
								</span>
							</div>

							<h1 className="text-display-section font-display font-bold">
								{event.title}
							</h1>
							<p className="max-w-xl text-base leading-relaxed text-white/85">
								{event.description || event.summary}
							</p>

							<div className="grid gap-3 pt-2 text-sm text-white/90 sm:grid-cols-3">
								<p className="flex items-center gap-2">
									<Calendar className="size-4 text-pink-soft" />
									{event.eventDateLabel}
								</p>
								<p className="flex items-center gap-2">
									<MapPin className="size-4 text-pink-soft" />
									{event.venueLocation}
								</p>
								<p className="flex items-center gap-2">
									<Users className="size-4 text-pink-soft" />
									{seatsLeft} seats left
								</p>
							</div>
						</div>
					</div>

					<div className="aspect-4/3 overflow-hidden bg-stage lg:col-span-5 lg:aspect-auto">
						<img
							src={event.coverImageUrl}
							alt={event.title}
							className="h-full w-full object-cover"
						/>
					</div>
				</div>
			</section>

			{/* Registration Form + Separate Event Enquiry Column */}
			<section className="mx-auto grid max-w-[1440px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
				<div className="lg:col-span-8">
					{submittedReg ? (
						<div className="space-y-6">
							<div className="border border-emerald-300 bg-emerald-50 p-6 text-emerald-950">
								<div className="flex items-start gap-3">
									<CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-700" />
									<div className="space-y-2">
										<h2 className="text-xl font-bold">
											{event.isFree
												? "Registration Confirmed!"
												: "Seat Reserved — Complete Payment"}
										</h2>
										<p className="text-sm">
											Ticket Code:{" "}
											<strong className="font-mono">
												{submittedReg.ticketCode}
											</strong>{" "}
											· Registered for <strong>{submittedReg.guestName}</strong>{" "}
											(Form v{submittedReg.formVersionNumber}).
										</p>

										{/* Private Virtual Meeting URL ONLY revealed when confirmed */}
										{submittedReg.status === "confirmed" &&
											event.privateVirtualUrl && (
												<div className="mt-3 border border-emerald-300 bg-white p-3 text-xs">
													<p className="font-semibold text-emerald-900">
														Private Virtual Access Link:
													</p>
													<a
														href={event.privateVirtualUrl}
														target="_blank"
														rel="noopener noreferrer"
														className="mt-1 inline-flex items-center gap-1 font-mono text-purple-brand underline"
													>
														{event.privateVirtualUrl}
														<ExternalLink className="size-3" />
													</a>
												</div>
											)}

										{submittedReg.status === "confirmed" && (
											<div className="pt-2">
												<Button
													type="button"
													size="sm"
													variant="deep"
													onClick={() =>
														downloadBrandedReceipt({
															reference: submittedReg.ticketCode,
															customerName: submittedReg.guestName,
															customerEmail: submittedReg.guestEmail,
															amountMinor: event.priceMinor,
															currency: event.currency,
															provider: event.isFree
																? "Free Registration"
																: "Verified",
															status: "confirmed",
															paidAt: submittedReg.createdAt,
															eventTitle: event.title,
														})
													}
												>
													<Download className="mr-1.5 size-3.5" />
													Download Ticket Confirmation (PDF)
												</Button>
											</div>
										)}
									</div>
								</div>
							</div>

							{!event.isFree && submittedReg.status === "pending_payment" && (
								<CheckoutFlow
									purpose="event_registration"
									targetId={submittedReg.ticketCode}
									title={`Event Ticket: ${event.title}`}
									description="Complete payment via Paystack or Flutterwave to confirm your ticket."
									customerName={submittedReg.guestName}
									customerEmail={submittedReg.guestEmail}
									amountMinor={event.priceMinor}
									currency={event.currency}
								/>
							)}
						</div>
					) : seatsLeft === 0 ? (
						<StateView
							variant="empty"
							title="This event is sold out"
							description="All seats have been reserved. Reach out on WhatsApp if you would like to join the waitlist."
						/>
					) : (
						<form
							onSubmit={handleSubmit}
							className="space-y-5 border border-border-subtle bg-canvas p-6 sm:p-8"
						>
							<div className="border-b border-border-subtle pb-4">
								<p className="text-mono-meta text-purple-brand">
									Guest Registration · No Account Required
								</p>
								<h2 className="text-heading-card mt-1 text-2xl text-ink">
									Reserve Your Seat
								</h2>
							</div>

							<div className="space-y-4">
								{event.formFields.map((field) => {
									const val = answers[field.key];
									return (
										<div key={field.id} className="space-y-1.5">
											{field.type !== "checkbox" && (
												<Label htmlFor={`ev-f-${field.id}`}>
													{field.label} {field.required ? "*" : ""}
												</Label>
											)}

											{field.type === "long_text" ? (
												<Textarea
													id={`ev-f-${field.id}`}
													rows={3}
													required={field.required}
													placeholder={field.placeholder}
													value={String(val ?? "")}
													onChange={(e) =>
														setAnswers((a) => ({
															...a,
															[field.key]: e.target.value,
														}))
													}
												/>
											) : field.type === "select" ? (
												<select
													id={`ev-f-${field.id}`}
													required={field.required}
													value={String(val ?? "")}
													onChange={(e) =>
														setAnswers((a) => ({
															...a,
															[field.key]: e.target.value,
														}))
													}
													className="min-h-11 w-full border border-border-subtle bg-canvas px-3 text-sm text-ink"
												>
													<option value="">Select an option...</option>
													{(field.options ?? []).map((opt) => (
														<option key={opt} value={opt}>
															{opt}
														</option>
													))}
												</select>
											) : field.type === "checkbox" ? (
												<label className="flex min-h-11 cursor-pointer items-center gap-3 border border-border-subtle bg-editorial px-3.5 text-sm text-ink">
													<input
														id={`ev-f-${field.id}`}
														type="checkbox"
														required={field.required}
														checked={Boolean(val)}
														onChange={(e) =>
															setAnswers((a) => ({
																...a,
																[field.key]: e.target.checked,
															}))
														}
														className="size-4 accent-purple-deep"
													/>
													<span>
														{field.label} {field.required ? "*" : ""}
													</span>
												</label>
											) : (
												<Input
													id={`ev-f-${field.id}`}
													type={
														field.type === "email"
															? "email"
															: field.type === "phone"
																? "tel"
																: field.type === "number"
																	? "number"
																	: field.type === "date"
																		? "date"
																		: "text"
													}
													required={field.required}
													placeholder={field.placeholder}
													value={String(val ?? "")}
													onChange={(e) =>
														setAnswers((a) => ({
															...a,
															[field.key]: e.target.value,
														}))
													}
												/>
											)}
										</div>
									);
								})}
							</div>

							<div className="pt-2">
								<Button
									type="submit"
									variant="deep"
									className="w-full sm:w-auto"
								>
									{event.isFree
										? "Confirm Free Registration"
										: `Reserve Seat & Pay ${formatMinorCurrency(event.priceMinor, event.currency)}`}
								</Button>
							</div>
						</form>
					)}
				</div>

				{/* Separate Event Enquiry Box (Explicitly distinct from Registration) */}
				<aside className="space-y-4 lg:col-span-4">
					<div className="space-y-3 border border-border-subtle bg-editorial p-6">
						<p className="text-mono-meta text-purple-brand">
							Questions Before Registering?
						</p>
						<h3 className="text-heading-card text-lg text-ink">
							Enquire About This Event
						</h3>
						<p className="text-sm leading-relaxed text-ink-secondary">
							Need group tickets, sponsorship info, or accessibility details?
							Message our studio team directly on WhatsApp — separate from seat
							registration.
						</p>
						<a
							href={whatsappEnquiryUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="text-mono-meta inline-flex min-h-11 w-full items-center justify-center gap-2 border border-ink bg-canvas px-4 text-ink hover:bg-purple-deep hover:border-purple-deep hover:text-white"
						>
							<MessageCircle className="size-4" />
							<span>Enquire on WhatsApp</span>
						</a>
					</div>
				</aside>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/events/$slug")({
	component: EventDetailPage,
});
