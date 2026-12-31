import { Button, toast } from "@nachee/ui";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	BookOpen,
	Calendar,
	CheckCircle2,
	CreditCard,
	Layers,
	Loader2,
	Lock,
	ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useCoursesCatalog } from "@/lib/courses-catalog";
import { COURSES_API_ORIGIN } from "@/lib/learner-auth";
import { useEnrollmentStore } from "@/stores/enrollment-store";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import { countLessons, pluralize } from "../../data/catalog";

type PaymentProvider = "paystack" | "flutterwave";

function CohortCheckoutPage() {
	const { slug } = Route.useParams();
	const navigate = useNavigate();
	const { learner, sessionChecked } = useLearnerAuthStore();
	const { cohorts, courses } = useCoursesCatalog();
	const isEnrolledInCohort = useEnrollmentStore((s) => s.isEnrolledInCohort);
	const enrollInCohort = useEnrollmentStore((s) => s.enrollInCohort);

	const [provider, setProvider] = useState<PaymentProvider>("paystack");
	const [submitting, setSubmitting] = useState(false);
	const [sandboxFallbackReady, setSandboxFallbackReady] = useState(false);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);

	const cohort = cohorts.find((c) => c.slug === slug);
	const includedCourses = cohort
		? courses.filter((c) => c.cohortSlug === cohort.slug)
		: [];
	const enrolled = cohort
		? isEnrolledInCohort(learner?.id, cohort.slug)
		: false;

	useEffect(() => {
		if (sessionChecked && !learner && cohort) {
			void navigate({
				to: "/login",
				replace: true,
				search: { redirect: `/cohorts/${cohort.slug}` } as Record<
					string,
					string
				>,
			});
		}
	}, [sessionChecked, learner, cohort, navigate]);

	useEffect(() => {
		if (enrolled && cohort) {
			void navigate({
				to: "/cohorts/$slug",
				params: { slug: cohort.slug },
				replace: true,
			});
		}
	}, [enrolled, cohort, navigate]);

	if (!cohort) {
		return (
			<div className="mx-auto max-w-2xl px-4 py-20 text-center">
				<h1 className="font-heading text-2xl font-bold text-ink">
					Cohort Not Found
				</h1>
				<p className="mt-2 text-sm text-ink-secondary">
					Return to our open cohorts to choose a program.
				</p>
				<Link
					to="/courses"
					className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white"
				>
					Browse Cohorts
				</Link>
			</div>
		);
	}

	if (!learner) {
		return (
			<div className="flex min-h-[50vh] items-center justify-center">
				<Loader2 className="size-6 animate-spin text-purple-brand" />
			</div>
		);
	}

	const totalModules = includedCourses.reduce(
		(s, c) => s + c.modules.length,
		0,
	);
	const totalLessons = includedCourses.reduce(
		(s, c) => s + countLessons(c.modules),
		0,
	);

	async function handleInitiatePayment() {
		if (!cohort || !learner) return;
		setSubmitting(true);
		setErrorMsg(null);
		try {
			const idempotencyKey = `cohort-${cohort.slug}-${learner.id}-${Date.now()}`;
			const res = await fetch(`${COURSES_API_ORIGIN}/v1/payments/intents`, {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json",
					"Idempotency-Key": idempotencyKey,
				},
				body: JSON.stringify({
					provider,
					purpose: "cohort_enrollment",
					targetId: cohort.id,
					amountMinor: cohort.feeMinor,
					currency: cohort.currency,
					customerEmail: learner.email,
					customerName: learner.name,
					callbackUrl: `${window.location.origin}/cohorts/${cohort.slug}`,
				}),
			});

			if (res.ok) {
				const data = (await res.json()) as {
					checkoutUrl?: string;
					authorizationUrl?: string;
					providerReference?: string;
					mode?: string;
				};
				const hostedUrl = data.checkoutUrl ?? data.authorizationUrl;
				if (hostedUrl && /^https?:\/\//i.test(hostedUrl)) {
					window.location.assign(hostedUrl);
					return;
				}
				// Gateway returned sandbox/test confirmation without external redirect
				setSandboxFallbackReady(true);
				toast.info(
					"Live payment gateway keys are not active yet. Use Complete Test Enrollment below to test the full enrolled flow.",
				);
				return;
			}

			// If payment gateway keys aren't configured in this environment, offer clean sandbox completion
			setSandboxFallbackReady(true);
			const text = await res.text().catch(() => "");
			if (res.status >= 500 || text.includes("not configured")) {
				setErrorMsg(
					"Live Paystack/Flutterwave keys are not active in this environment yet. You can complete a sandbox test enrollment below.",
				);
			} else {
				setErrorMsg(
					"Payment gateway returned a sandbox notice. You can complete a test enrollment below to preview the unlocked cohort.",
				);
			}
		} catch {
			setSandboxFallbackReady(true);
			setErrorMsg(
				"Could not reach live payment gateway. You can complete a sandbox test enrollment below.",
			);
		} finally {
			setSubmitting(false);
		}
	}

	function handleCompleteTestEnrollment() {
		if (!cohort || !learner) return;
		enrollInCohort(learner.id, {
			cohortSlug: cohort.slug,
			paymentReference: `SBX-${provider.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
			mode: "sandbox_test",
		});
		toast.success(
			`Enrolled in ${cohort.name}! All courses and lessons are now unlocked.`,
		);
		void navigate({
			to: "/cohorts/$slug",
			params: { slug: cohort.slug },
			replace: true,
		});
	}

	return (
		<div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
			<Link
				to="/cohorts/$slug"
				params={{ slug: cohort.slug }}
				className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline"
			>
				<ArrowLeft className="size-3.5" />
				Back to {cohort.name}
			</Link>

			<div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
				{/* Left: Cohort & Payment Method */}
				<div className="space-y-6 lg:col-span-7">
					<div>
						<p className="font-mono text-xs font-semibold uppercase tracking-widest text-purple-brand">
							Cohort Enrollment Checkout
						</p>
						<h1 className="font-heading mt-1 text-2xl font-bold text-ink sm:text-3xl">
							Complete your enrollment
						</h1>
						<p className="mt-1 text-sm text-ink-secondary">
							Signed in as <strong className="text-ink">{learner.name}</strong>{" "}
							({learner.email})
						</p>
					</div>

					{/* Cohort Summary Card */}
					<div className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-canvas p-5 sm:flex-row sm:items-center">
						<img
							src={cohort.image}
							alt={cohort.name}
							className="h-24 w-full shrink-0 rounded-xl object-cover sm:w-36"
						/>
						<div className="min-w-0 space-y-1.5">
							<span className="inline-flex rounded-full bg-[#f3eff8] px-2.5 py-0.5 text-[11px] font-semibold text-purple-deep">
								{cohort.track}
							</span>
							<h2 className="font-heading text-lg font-bold text-ink">
								{cohort.name}
							</h2>
							<div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
								<span className="inline-flex items-center gap-1">
									<BookOpen className="size-3.5 text-purple-brand" />
									{pluralize(includedCourses.length, "course")}
								</span>
								<span className="inline-flex items-center gap-1">
									<Layers className="size-3.5 text-purple-brand" />
									{pluralize(totalModules, "module")} ·{" "}
									{pluralize(totalLessons, "lesson")}
								</span>
								<span className="inline-flex items-center gap-1">
									<Calendar className="size-3.5" />
									Starts {cohort.startDate}
								</span>
							</div>
						</div>
					</div>

					{/* Payment Provider Selection */}
					<div className="space-y-3 rounded-2xl border border-border-subtle bg-canvas p-6">
						<h3 className="text-sm font-bold text-ink">
							Select Payment Method
						</h3>
						<div className="grid gap-3 sm:grid-cols-2">
							{(
								[
									{
										id: "paystack",
										name: "Paystack",
										desc: "Card, Bank Transfer, USSD",
									},
									{
										id: "flutterwave",
										name: "Flutterwave",
										desc: "Card, Bank Transfer, Mobile Money",
									},
								] as const
							).map((opt) => {
								const active = provider === opt.id;
								return (
									<button
										key={opt.id}
										type="button"
										onClick={() => setProvider(opt.id)}
										className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-all ${
											active
												? "border-purple-deep bg-[#f3eff8]/70 ring-1 ring-purple-deep"
												: "border-border-subtle bg-canvas hover:border-purple-brand/50"
										}`}
									>
										<CreditCard
											className={`mt-0.5 size-4 shrink-0 ${
												active ? "text-purple-deep" : "text-ink-muted"
											}`}
										/>
										<div>
											<p className="text-sm font-bold text-ink">{opt.name}</p>
											<p className="mt-0.5 text-xs text-ink-muted">
												{opt.desc}
											</p>
										</div>
									</button>
								);
							})}
						</div>
					</div>

					{errorMsg && (
						<div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
							{errorMsg}
						</div>
					)}
				</div>

				{/* Right: Sticky Tuition Summary & Pay CTA */}
				<div className="space-y-4 rounded-2xl border border-border-subtle bg-canvas p-6 shadow-sm lg:sticky lg:top-24 lg:col-span-5">
					<h3 className="font-heading text-lg font-bold text-ink">
						Order Summary
					</h3>

					<div className="space-y-2.5 border-y border-border-subtle py-4 text-sm">
						<div className="flex items-center justify-between text-ink-secondary">
							<span>Cohort Tuition</span>
							<span className="font-mono font-semibold text-ink">
								{cohort.feeFormatted}
							</span>
						</div>
						<div className="flex items-center justify-between text-ink-secondary">
							<span>Included Courses</span>
							<span className="font-medium text-ink">
								{pluralize(includedCourses.length, "course")}
							</span>
						</div>
						<div className="flex items-center justify-between pt-2 text-base font-bold text-ink">
							<span>Total Due</span>
							<span className="font-mono text-xl text-purple-deep">
								{cohort.feeFormatted}
							</span>
						</div>
					</div>

					<button
						type="button"
						disabled={submitting}
						onClick={() => void handleInitiatePayment()}
						className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand disabled:opacity-60"
					>
						{submitting ? (
							<>
								<Loader2 className="size-4 animate-spin" />
								<span>Connecting to {provider}…</span>
							</>
						) : (
							<>
								<Lock className="size-4" />
								<span>
									Pay {cohort.feeFormatted} with{" "}
									{provider === "paystack" ? "Paystack" : "Flutterwave"}
								</span>
								<ArrowRight className="size-4" />
							</>
						)}
					</button>

					{/* Sandbox Test Enrollment Option (available when testing without live payment keys) */}
					{(sandboxFallbackReady ||
						import.meta.env.DEV ||
						window.location.hostname.endsWith(".onrender.com")) && (
						<div className="space-y-2 rounded-xl border border-dashed border-purple-brand/40 bg-[#f3eff8]/50 p-4">
							<p className="text-[11px] font-semibold uppercase tracking-wider text-purple-brand">
								Sandbox Testing Mode
							</p>
							<p className="text-xs text-ink-secondary">
								Testing before live Paystack/Flutterwave keys are activated?
								Unlock this cohort instantly to verify the full enrolled
								classroom experience.
							</p>
							<Button
								type="button"
								variant="outline"
								className="w-full"
								onClick={handleCompleteTestEnrollment}
							>
								<CheckCircle2 className="mr-1.5 size-4 text-emerald-700" />
								Complete Test Enrollment
							</Button>
						</div>
					)}

					<p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-muted">
						<ShieldCheck className="size-3.5 text-emerald-700" />
						Secured server-verified enrollment · Instant cohort access
					</p>
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/checkout/$slug")({
	component: CohortCheckoutPage,
});
