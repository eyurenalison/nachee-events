import { zodResolver } from "@hookform/resolvers/zod";
import { BrandLogo, Input, Label, toast } from "@nachee/ui";
import {
	createFileRoute,
	Link,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	ArrowRight,
	Check,
	Circle,
	Eye,
	EyeOff,
	Loader2,
	Lock,
	Mail,
	User,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
	evaluatePasswordStrength,
	parseSafeRedirect,
	resendVerificationEmail,
	signUpLearner,
} from "@/lib/learner-auth";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";

const ACCOUNT_BENEFITS = [
	"Enroll in structured Nachee Events & Baking cohorts",
	"Stream private HD studio lessons with captions & resume",
	"Receive verified PDF certificates on completion",
] as const;

const registerSchema = z
	.object({
		name: z.string().trim().min(2, "Please enter your full name"),
		email: z.string().trim().email("Enter a valid email address"),
		password: z
			.string()
			.min(8, "Password must be at least 8 characters")
			.refine((val) => evaluatePasswordStrength(val).isAcceptable, {
				message:
					"Use a stronger password (include uppercase, lowercase, and a number or symbol)",
			}),
		confirmPassword: z.string().min(1, "Please confirm your password"),
	})
	.refine((data) => data.password === data.confirmPassword, {
		path: ["confirmPassword"],
		message: "Passwords do not match",
	});

type RegisterValues = z.infer<typeof registerSchema>;

function LearnerRegisterPage() {
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const [verificationEmailSentTo, setVerificationEmailSentTo] = useState<
		string | null
	>(null);
	const { learner, setFromPrincipal } = useLearnerAuthStore();
	const navigate = useNavigate();
	const searchStr = useRouterState({
		select: (state) => state.location.searchStr,
	});
	const safeRedirectRef = useRef<string | null>(
		parseSafeRedirect(
			searchStr ||
				(typeof window !== "undefined" ? window.location.search : ""),
		),
	);
	const parsedCurrent = parseSafeRedirect(searchStr);
	if (parsedCurrent) {
		safeRedirectRef.current = parsedCurrent;
	}
	const safeRedirect = safeRedirectRef.current;
	const didRedirectRef = useRef(false);

	useEffect(() => {
		if (learner && !didRedirectRef.current) {
			didRedirectRef.current = true;
			void navigate({
				to: safeRedirectRef.current ?? "/dashboard",
				replace: true,
			});
		}
	}, [learner, navigate]);

	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
	} = useForm<RegisterValues>({
		resolver: zodResolver(registerSchema),
		mode: "onChange",
	});

	const passwordValue = watch("password") ?? "";
	const confirmValue = watch("confirmPassword") ?? "";
	const strength = useMemo(
		() => evaluatePasswordStrength(passwordValue),
		[passwordValue],
	);
	const passwordsMatch =
		confirmValue.length > 0 && passwordValue === confirmValue;

	const onSubmit = async (values: RegisterValues) => {
		setServerError(null);
		setSubmitting(true);
		try {
			const result = await signUpLearner({
				name: values.name,
				email: values.email,
				password: values.password,
				callbackPath: safeRedirect ?? "/dashboard",
			});
			if (result.requiresVerification || !result.principal) {
				setVerificationEmailSentTo(result.email);
				toast.success("Account created! Please check your email to verify.");
				return;
			}
			setFromPrincipal(result.principal);
			toast.success(`Welcome to Nachee Events, ${result.principal.name}!`);
			if (safeRedirect) {
				void navigate({ to: safeRedirect, replace: true });
			} else {
				void navigate({ to: "/dashboard", replace: true });
			}
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Unable to create account. Please try again.";
			setServerError(message);
			toast.error(message);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
			<motion.div
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
				className="grid overflow-hidden rounded-3xl border border-border-subtle bg-canvas shadow-[0_24px_80px_-24px_rgba(22,11,36,0.16)] lg:grid-cols-12"
			>
				{/* Left Curated Studio Panel */}
				<div className="relative hidden flex-col justify-between overflow-hidden bg-[#160b24] p-10 text-white lg:col-span-5 lg:flex">
					<img
						src="/images/course-wedding.jpg"
						alt=""
						aria-hidden="true"
						className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
					/>
					<div className="absolute inset-0 bg-gradient-to-b from-[#160b24]/85 via-[#160b24]/80 to-purple-deep/90" />

					<div className="relative z-10">
						<BrandLogo variant="light" className="h-20" />
						<p className="mt-6 text-xs font-semibold uppercase tracking-widest text-pink-brand">
							Cohort Learning Studio
						</p>
						<h2 className="font-heading mt-2 text-3xl font-semibold leading-tight text-white">
							Start learning with Nachee Events.
						</h2>
						<ul className="mt-6 space-y-3.5 text-sm text-white/85">
							{ACCOUNT_BENEFITS.map((benefit) => (
								<li key={benefit} className="flex items-start gap-2.5">
									<span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-pink-brand/20 text-pink-brand">
										<Check className="size-3.5" aria-hidden="true" />
									</span>
									<span>{benefit}</span>
								</li>
							))}
						</ul>
					</div>

					<p className="relative z-10 border-t border-white/15 pt-5 text-xs text-white/55">
						Nachee Events • Events Management &amp; Bespoke Baking
					</p>
				</div>

				{/* Right Registration Form */}
				<div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7 lg:p-12">
					<div className="mx-auto w-full max-w-md">
						<div className="space-y-2">
							<p className="text-xs font-semibold uppercase tracking-widest text-purple-brand">
								Create Learner Account
							</p>
							<h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
								Join Nachee Events
							</h1>
							<p className="text-sm text-ink-muted">
								Create your personal learner account to enroll in upcoming
								cohorts and track your progress.
							</p>
						</div>

						{verificationEmailSentTo ? (
							<div className="mt-7 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
								<div className="inline-flex size-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
									<Mail className="size-5" />
								</div>
								<div className="space-y-1.5">
									<h2 className="font-heading text-lg font-bold text-ink">
										Verify your email address
									</h2>
									<p className="text-sm leading-relaxed text-ink-secondary">
										We sent a confirmation link to{" "}
										<span className="font-semibold text-ink">
											{verificationEmailSentTo}
										</span>
										. Click the link in your inbox to activate your account and
										sign in automatically.
									</p>
								</div>
								<button
									type="button"
									onClick={async () => {
										await resendVerificationEmail(
											verificationEmailSentTo,
											safeRedirect ?? "/dashboard",
										);
										toast.success("Verification email resent.");
									}}
									className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
								>
									Resend Verification Email
								</button>
							</div>
						) : (
							<form
								onSubmit={handleSubmit(onSubmit)}
								className="mt-7 space-y-4"
								noValidate
							>
								{serverError && (
									<div
										role="alert"
										className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
									>
										{serverError}
									</div>
								)}

								<div className="space-y-1.5">
									<Label
										htmlFor="reg-name"
										className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
									>
										Full Name
									</Label>
									<div className="relative">
										<User
											className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
											aria-hidden="true"
										/>
										<Input
											id="reg-name"
											autoComplete="name"
											placeholder="e.g. Chidinma Okafor"
											className="h-12 rounded-xl border-border-subtle bg-editorial/40 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
											{...register("name")}
										/>
									</div>
									{errors.name && (
										<p className="text-xs font-medium text-red-600">
											{errors.name.message}
										</p>
									)}
								</div>

								<div className="space-y-1.5">
									<Label
										htmlFor="reg-email"
										className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
									>
										Email Address
									</Label>
									<div className="relative">
										<Mail
											className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
											aria-hidden="true"
										/>
										<Input
											id="reg-email"
											type="email"
											autoComplete="email"
											placeholder="you@example.com"
											className="h-12 rounded-xl border-border-subtle bg-editorial/40 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
											{...register("email")}
										/>
									</div>
									{errors.email && (
										<p className="text-xs font-medium text-red-600">
											{errors.email.message}
										</p>
									)}
								</div>

								<div className="space-y-1.5">
									<div className="flex items-center justify-between gap-2">
										<Label
											htmlFor="reg-password"
											className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
										>
											Password
										</Label>
										{passwordValue.length > 0 && (
											<span
												className={`text-xs font-bold ${strength.textColor}`}
											>
												{strength.label}
											</span>
										)}
									</div>
									<div className="relative">
										<Lock
											className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
											aria-hidden="true"
										/>
										<Input
											id="reg-password"
											type={showPassword ? "text" : "password"}
											autoComplete="new-password"
											placeholder="Create a strong password"
											className="h-12 rounded-xl border-border-subtle bg-editorial/40 pr-11 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
											{...register("password")}
										/>
										<button
											type="button"
											onClick={() => setShowPassword((prev) => !prev)}
											aria-label={
												showPassword ? "Hide password" : "Show password"
											}
											className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-editorial hover:text-ink"
										>
											{showPassword ? (
												<EyeOff className="size-4" />
											) : (
												<Eye className="size-4" />
											)}
										</button>
									</div>

									{/* 4-Segment Visual Password Strength Bar */}
									<div className="grid grid-cols-4 gap-1.5 pt-1">
										{[1, 2, 3, 4].map((segment) => (
											<div
												key={segment}
												className={`h-1.5 rounded-full transition-all duration-300 ${
													strength.score >= segment
														? strength.barColor
														: "bg-border-subtle/70"
												}`}
											/>
										))}
									</div>

									{/* Live Password Requirements Checklist */}
									<ul className="grid grid-cols-1 gap-1 pt-1.5 text-xs sm:grid-cols-2">
										{strength.rules.map((rule) => (
											<li
												key={rule.id}
												className={`flex items-center gap-1.5 transition-colors ${
													rule.met
														? "text-emerald-700 font-medium"
														: "text-ink-muted"
												}`}
											>
												{rule.met ? (
													<Check className="size-3.5 shrink-0 text-emerald-600" />
												) : (
													<Circle className="size-3 shrink-0 text-ink-muted/50" />
												)}
												<span>{rule.label}</span>
											</li>
										))}
									</ul>

									{errors.password && (
										<p className="text-xs font-medium text-red-600">
											{errors.password.message}
										</p>
									)}
								</div>

								<div className="space-y-1.5">
									<Label
										htmlFor="reg-confirm-password"
										className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
									>
										Confirm Password
									</Label>
									<div className="relative">
										<Lock
											className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
											aria-hidden="true"
										/>
										<Input
											id="reg-confirm-password"
											type={showConfirm ? "text" : "password"}
											autoComplete="new-password"
											placeholder="Re-enter your password"
											className="h-12 rounded-xl border-border-subtle bg-editorial/40 pr-11 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
											{...register("confirmPassword")}
										/>
										<button
											type="button"
											onClick={() => setShowConfirm((prev) => !prev)}
											aria-label={
												showConfirm
													? "Hide confirm password"
													: "Show confirm password"
											}
											className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-editorial hover:text-ink"
										>
											{showConfirm ? (
												<EyeOff className="size-4" />
											) : (
												<Eye className="size-4" />
											)}
										</button>
									</div>
									{passwordsMatch && !errors.confirmPassword && (
										<p className="flex items-center gap-1 text-xs font-medium text-emerald-700">
											<Check className="size-3.5" /> Passwords match
										</p>
									)}
									{errors.confirmPassword && (
										<p className="text-xs font-medium text-red-600">
											{errors.confirmPassword.message}
										</p>
									)}
								</div>

								<button
									type="submit"
									disabled={submitting}
									className="group mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#160b24] px-6 text-sm font-semibold text-white transition-all hover:bg-purple-brand disabled:cursor-not-allowed disabled:opacity-60"
								>
									{submitting ? (
										<>
											<Loader2 className="size-4 animate-spin" />
											<span>Creating Account…</span>
										</>
									) : (
										<>
											<span>Create Account</span>
											<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
										</>
									)}
								</button>
							</form>
						)}

						<p className="mt-6 text-center text-sm text-ink-muted">
							Already have an account?{" "}
							<Link
								to="/login"
								search={
									safeRedirect
										? ({ redirect: safeRedirect } as Record<string, string>)
										: ({} as Record<string, string>)
								}
								className="font-semibold text-purple-brand hover:underline"
							>
								Sign in
							</Link>
						</p>
					</div>
				</div>
			</motion.div>
		</div>
	);
}

export const Route = createFileRoute("/register")({
	component: LearnerRegisterPage,
});
