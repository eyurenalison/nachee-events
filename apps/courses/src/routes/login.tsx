import {
	Alert,
	AlertDescription,
	AlertTitle,
	BrandLogo,
	Button,
	Input,
	Label,
	toast,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ShieldAlert } from "lucide-react";
import { useState } from "react";

function LearnerLoginPage() {
	const [view, setView] = useState<"login" | "recovery" | "session-conflict">(
		"login",
	);

	return (
		<div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
			<div className="grid overflow-hidden rounded-3xl border border-border-subtle bg-canvas shadow-sm lg:grid-cols-12">
				{/* Left Editorial Studio Panel (Desktop) */}
				<div className="relative hidden flex-col justify-between bg-[#160b24] p-10 text-white lg:col-span-5 lg:flex">
					<div>
						<BrandLogo variant="light" className="h-24" />
						<h2 className="font-heading mt-6 text-3xl font-semibold leading-tight text-white">
							Welcome back to your learning studio.
						</h2>
						<p className="mt-3 text-sm leading-relaxed text-white/75">
							Pick up right where you left off across your enrolled cohorts,
							private HD lessons, and completion certificates.
						</p>
					</div>

					<div className="mt-8 overflow-hidden rounded-2xl border border-white/15">
						<img
							src="/images/academy-hero-bright.jpg"
							alt="Nachee Events sunlit studio"
							className="aspect-4/3 w-full object-cover"
						/>
					</div>
				</div>

				{/* Right Clean Auth Form */}
				<div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
					<div className="mx-auto w-full max-w-md">
						<div className="space-y-2">
							<h1 className="font-heading text-2xl font-semibold text-ink sm:text-3xl">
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
								onSubmit={(e) => {
									e.preventDefault();
									toast.info(
										"Submitting credentials to Better Auth (/v1/auth).",
									);
								}}
								className="mt-8 space-y-5"
							>
								<div className="space-y-1.5">
									<Label htmlFor="learner-email">Email address</Label>
									<Input
										id="learner-email"
										type="email"
										autoComplete="email"
										placeholder="you@example.com"
										required
									/>
								</div>

								<div className="space-y-1.5">
									<div className="flex items-center justify-between gap-2">
										<Label htmlFor="learner-password">Password</Label>
										<button
											type="button"
											onClick={() => setView("recovery")}
											className="text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
										>
											Forgot password?
										</button>
									</div>
									<Input
										id="learner-password"
										type="password"
										autoComplete="current-password"
										placeholder="Enter your password"
										required
									/>
								</div>

								<Button
									type="submit"
									size="lg"
									className="w-full rounded-full bg-[#160b24] text-white hover:bg-purple-brand"
								>
									<span>Sign In</span>
									<ArrowRight className="size-4" />
								</Button>

								<p className="pt-2 text-center text-sm text-ink-muted">
									New to Nachee Events?{" "}
									<Link
										to="/register"
										className="font-semibold text-purple-brand hover:underline"
									>
										Create an account
									</Link>
								</p>
							</form>
						)}

						{view === "recovery" && (
							<form
								onSubmit={(e) => {
									e.preventDefault();
									toast.success(
										"Password reset link sent if an account matches that email.",
									);
									setView("login");
								}}
								className="mt-8 space-y-5"
							>
								<div className="space-y-1.5">
									<Label htmlFor="learner-recovery-email">Email address</Label>
									<Input
										id="learner-recovery-email"
										type="email"
										required
										placeholder="you@example.com"
									/>
								</div>

								<Button
									type="submit"
									size="lg"
									className="w-full rounded-full bg-[#160b24] text-white hover:bg-purple-brand"
								>
									Send Reset Link
								</Button>

								<button
									type="button"
									onClick={() => setView("login")}
									className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink cursor-pointer"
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
								className="mt-8 space-y-5"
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
									/>
								</div>
								<Button
									type="submit"
									size="lg"
									className="w-full rounded-full bg-[#160b24] text-white hover:bg-purple-brand"
								>
									Verify &amp; Continue Here
								</Button>
								<button
									type="button"
									onClick={() => setView("login")}
									className="inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-ink-secondary hover:text-ink cursor-pointer"
								>
									Cancel
								</button>
							</form>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/login")({
	component: LearnerLoginPage,
});
