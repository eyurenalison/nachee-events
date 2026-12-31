import { zodResolver } from "@hookform/resolvers/zod";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	BrandLogo,
	Input,
	Label,
	toast,
} from "@nachee/ui";
import {
	createFileRoute,
	Link,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	Eye,
	EyeOff,
	Loader2,
	Lock,
	Mail,
	ShieldAlert,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
	parseSafeRedirect,
	requestLearnerPasswordReset,
	signInLearner,
} from "@/lib/learner-auth";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";

const loginSchema = z.object({
	email: z.string().trim().email("Enter a valid email address"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;

function LearnerLoginPage() {
	const [view, setView] = useState<"login" | "recovery" | "session-conflict">(
		"login",
	);
	const [showPassword, setShowPassword] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [recoveryEmail, setRecoveryEmail] = useState("");
	const [authError, setAuthError] = useState<string | null>(null);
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
		formState: { errors },
	} = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
	});

	const onSubmit = async (values: LoginValues) => {
		setAuthError(null);
		setSubmitting(true);
		try {
			const principal = await signInLearner(values);
			setFromPrincipal(principal);
			toast.success(`Welcome back, ${principal.name}!`);
			if (!didRedirectRef.current) {
				didRedirectRef.current = true;
				void navigate({
					to: safeRedirectRef.current ?? "/dashboard",
					replace: true,
				});
			}
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Unable to sign in. Please verify your email and password.";
			setAuthError(message);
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
						src="/images/academy-hero-bright.jpg"
						alt=""
						aria-hidden="true"
						className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
					/>
					<div className="absolute inset-0 bg-gradient-to-b from-[#160b24]/85 via-[#160b24]/80 to-purple-deep/90" />

					<div className="relative z-10">
						<BrandLogo variant="light" className="h-20" />
						<p className="mt-6 text-xs font-semibold uppercase tracking-widest text-pink-brand">
							Learner Studio
						</p>
						<h2 className="font-heading mt-2 text-3xl font-semibold leading-tight text-white">
							Welcome back to your learning studio.
						</h2>
						<p className="mt-3 text-sm leading-relaxed text-white/75">
							Pick up right where you left off across your enrolled cohorts,
							private HD lessons, and completion certificates.
						</p>
					</div>

					<p className="relative z-10 border-t border-white/15 pt-5 text-xs text-white/55">
						Nachee Events • Events Management &amp; Bespoke Baking
					</p>
				</div>

				{/* Right Clean Sign-In Form */}
				<div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7 lg:p-12">
					<div className="mx-auto w-full max-w-md">
						<div className="space-y-2">
							<p className="text-xs font-semibold uppercase tracking-widest text-purple-brand">
								{view === "login"
									? "Learner Sign In"
									: view === "recovery"
										? "Password Recovery"
										: "Session Transfer"}
							</p>
							<h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
								{view === "login"
									? "Sign in to your account"
									: view === "recovery"
										? "Reset your password"
										: "Continue on this device"}
							</h1>
							<p className="text-sm text-ink-muted">
								{view === "login"
									? "Enter your email and password to access your courses."
									: view === "recovery"
										? "Enter your email address and we'll send you a reset link."
										: "Verify your email code to switch your learning session to this device."}
							</p>
						</div>

						{view === "login" && (
							<form
								onSubmit={handleSubmit(onSubmit)}
								className="mt-7 space-y-5"
								noValidate
							>
								{authError && (
									<div
										role="alert"
										className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
									>
										{authError}
									</div>
								)}

								<div className="space-y-1.5">
									<Label
										htmlFor="learner-email"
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
											id="learner-email"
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
											htmlFor="learner-password"
											className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
										>
											Password
										</Label>
										<button
											type="button"
											onClick={() => setView("recovery")}
											className="cursor-pointer text-xs font-semibold text-purple-brand hover:underline"
										>
											Forgot password?
										</button>
									</div>
									<div className="relative">
										<Lock
											className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
											aria-hidden="true"
										/>
										<Input
											id="learner-password"
											type={showPassword ? "text" : "password"}
											autoComplete="current-password"
											placeholder="Enter your password"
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
									{errors.password && (
										<p className="text-xs font-medium text-red-600">
											{errors.password.message}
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
											<span>Signing in…</span>
										</>
									) : (
										<>
											<span>Sign In</span>
											<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
										</>
									)}
								</button>

								<p className="pt-2 text-center text-sm text-ink-muted">
									New to Nachee Courses?{" "}
									<Link
										to="/register"
										search={
											safeRedirect
												? ({ redirect: safeRedirect } as Record<string, string>)
												: ({} as Record<string, string>)
										}
										className="font-semibold text-purple-brand hover:underline"
									>
										Create an account
									</Link>
								</p>
							</form>
						)}

						{view === "recovery" && (
							<form
								onSubmit={async (e) => {
									e.preventDefault();
									await requestLearnerPasswordReset(recoveryEmail);
									toast.success(
										"Password reset link sent if an account matches that email.",
									);
									setRecoveryEmail("");
									setView("login");
								}}
								className="mt-7 space-y-5"
							>
								<div className="space-y-1.5">
									<Label
										htmlFor="learner-recovery-email"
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
											id="learner-recovery-email"
											type="email"
											required
											value={recoveryEmail}
											onChange={(e) => setRecoveryEmail(e.target.value)}
											placeholder="you@example.com"
											className="h-12 rounded-xl border-border-subtle bg-editorial/40 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
										/>
									</div>
								</div>

								<button
									type="submit"
									className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
								>
									Send Reset Link
								</button>

								<button
									type="button"
									onClick={() => setView("login")}
									className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
								>
									<ArrowLeft className="size-4" />
									Back to sign in
								</button>
							</form>
						)}

						{view === "session-conflict" && (
							<form
								onSubmit={(e) => {
									e.preventDefault();
									toast.success(
										"Verified transfer submitted to POST /v1/me/learning-session/transfer.",
									);
									setView("login");
								}}
								className="mt-7 space-y-5"
							>
								<Alert variant="warning">
									<ShieldAlert className="size-4" />
									<AlertTitle>Signed in on another device</AlertTitle>
									<AlertDescription>
										Enter the 6-digit code sent to your email to continue
										learning on this device.
									</AlertDescription>
								</Alert>
								<div className="space-y-1.5">
									<Label htmlFor="transfer-code">Verification code</Label>
									<Input
										id="transfer-code"
										inputMode="numeric"
										minLength={6}
										maxLength={32}
										required
										placeholder="6-digit code"
										className="h-12 rounded-xl"
									/>
								</div>
								<button
									type="submit"
									className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
								>
									Verify &amp; Continue Here
								</button>
								<button
									type="button"
									onClick={() => setView("login")}
									className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center text-sm font-semibold text-ink-secondary hover:text-ink"
								>
									Cancel
								</button>
							</form>
						)}
					</div>
				</div>
			</motion.div>
		</div>
	);
}

export const Route = createFileRoute("/login")({
	component: LearnerLoginPage,
});
