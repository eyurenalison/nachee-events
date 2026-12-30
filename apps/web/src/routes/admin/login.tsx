import { zodResolver } from "@hookform/resolvers/zod";
import { BrandLogo, Input, Label, toast } from "@nachee/ui";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	Eye,
	EyeOff,
	Loader2,
	Lock,
	Mail,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
	ADMIN_SESSION_QUERY_KEY,
	fetchAdminSession,
	signInAdmin,
} from "@/lib/admin-auth";

const adminLoginSchema = z.object({
	email: z.string().email("Enter a valid staff email address"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

function AdminLoginPage() {
	const [mode, setMode] = useState<"login" | "recovery">("login");
	const [showPassword, setShowPassword] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [authError, setAuthError] = useState<string | null>(null);
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	// If already signed in as an admin, go straight to /admin
	useEffect(() => {
		let cancelled = false;
		fetchAdminSession().then((principal) => {
			if (!cancelled && principal) {
				queryClient.setQueryData(ADMIN_SESSION_QUERY_KEY, principal);
				navigate({ to: "/admin", replace: true });
			}
		});
		return () => {
			cancelled = true;
		};
	}, [navigate, queryClient]);

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<AdminLoginValues>({
		resolver: zodResolver(adminLoginSchema),
	});

	const onSubmit = async (values: AdminLoginValues) => {
		setAuthError(null);
		setSubmitting(true);
		try {
			const principal = await signInAdmin(values);
			queryClient.setQueryData(ADMIN_SESSION_QUERY_KEY, principal);
			toast.success(`Welcome back, ${principal.name}.`);
			navigate({ to: "/admin", replace: true });
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Unable to sign in. Please verify your credentials.";
			setAuthError(message);
			toast.error(message);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="relative flex min-h-svh items-center justify-center bg-editorial px-4 py-8 sm:px-6 lg:py-12">
			<motion.div
				initial={{ opacity: 0, y: 14 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
				className="mx-auto w-full max-w-5xl"
			>
				<div className="grid overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-[0_24px_80px_-24px_rgba(24,18,32,0.16)] lg:grid-cols-12">
					{/* Left Curated Studio Visual Panel */}
					<div className="relative hidden flex-col justify-between overflow-hidden bg-stage p-10 text-white lg:col-span-5 lg:flex">
						<img
							src="/images/hero-luxury-bright.jpg"
							alt=""
							aria-hidden="true"
							className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-luminosity"
						/>
						<div className="absolute inset-0 bg-gradient-to-b from-stage/85 via-stage/75 to-purple-deep/90" />

						<div className="relative z-10 space-y-6">
							<BrandLogo variant="light" className="h-20" />
							<div className="space-y-3 pt-2">
								<p className="text-mono-meta text-pink-brand">
									Staff Operations Studio
								</p>
								<h2 className="font-display text-3xl font-bold leading-snug text-white">
									Calm control over every event, cohort, and client story.
								</h2>
							</div>
						</div>

						<div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-white/65">
							<span className="text-white/45">Nachee Events</span>
						</div>
					</div>

					{/* Right Clean Sign-In Workspace */}
					<div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7 lg:p-12">
						<div>
							{/* Mobile Brand Header */}
							<div className="mb-8 flex items-center justify-between border-b border-border-subtle pb-5 lg:hidden">
								<BrandLogo variant="dark" className="h-12" />
								<span className="text-mono-meta rounded-full bg-blush px-3 py-1 text-purple-deep">
									Staff Portal
								</span>
							</div>

							<div className="space-y-2">
								<p className="text-mono-meta text-purple-brand">
									{mode === "login"
										? "Administrator Sign In"
										: "Password Reset"}
								</p>
								<h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
									{mode === "login" ? "Welcome back" : "Recover your account"}
								</h1>
								<p className="text-sm leading-relaxed text-ink-muted">
									{mode === "login"
										? "Sign in with your Nachee Events staff email and password."
										: "Enter your verified staff email address and we will send recovery instructions."}
								</p>
							</div>

							{mode === "login" ? (
								<form
									onSubmit={handleSubmit(onSubmit)}
									className="mt-8 space-y-5"
									noValidate
								>
									{authError && (
										<div
											role="alert"
											className="rounded-xl border border-[#991b1b]/25 bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#991b1b]"
										>
											{authError}
										</div>
									)}

									<div className="space-y-1.5">
										<Label
											htmlFor="admin-email"
											className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
										>
											Staff Email
										</Label>
										<div className="relative">
											<Mail
												className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
												aria-hidden="true"
											/>
											<Input
												id="admin-email"
												type="email"
												autoComplete="email"
												placeholder="admin@nachee-events.com"
												className="h-12 rounded-xl border-border-subtle bg-editorial/40 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
												{...register("email")}
											/>
										</div>
										{errors.email && (
											<p className="text-xs font-medium text-[#991b1b]">
												{errors.email.message}
											</p>
										)}
									</div>

									<div className="space-y-1.5">
										<div className="flex items-center justify-between gap-2">
											<Label
												htmlFor="admin-password"
												className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
											>
												Password
											</Label>
											<button
												type="button"
												onClick={() => setMode("recovery")}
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
												id="admin-password"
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
											<p className="text-xs font-medium text-[#991b1b]">
												{errors.password.message}
											</p>
										)}
									</div>

									<button
										type="submit"
										disabled={submitting}
										className="group mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-deep px-6 text-sm font-semibold text-white transition-all hover:bg-purple-brand disabled:cursor-not-allowed disabled:opacity-60"
									>
										{submitting ? (
											<>
												<Loader2 className="size-4 animate-spin" />
												<span>Signing in…</span>
											</>
										) : (
											<>
												<span>Sign In to Admin</span>
												<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
											</>
										)}
									</button>
								</form>
							) : (
								<form
									onSubmit={(e) => {
										e.preventDefault();
										toast.success(
											"If this staff account exists, recovery instructions have been queued.",
										);
										setMode("login");
									}}
									className="mt-8 space-y-5"
								>
									<div className="space-y-1.5">
										<Label
											htmlFor="recovery-email"
											className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
										>
											Verified Staff Email
										</Label>
										<div className="relative">
											<Mail
												className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
												aria-hidden="true"
											/>
											<Input
												id="recovery-email"
												type="email"
												required
												placeholder="admin@nachee-events.com"
												className="h-12 rounded-xl border-border-subtle bg-editorial/40 pl-10 text-sm focus:border-purple-deep focus:bg-canvas"
											/>
										</div>
									</div>

									<button
										type="submit"
										className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-deep px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand"
									>
										Send Recovery Link
									</button>

									<button
										type="button"
										onClick={() => setMode("login")}
										className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
									>
										<ArrowLeft className="size-4" />
										Back to Sign In
									</button>
								</form>
							)}
						</div>

						<div className="mt-10 flex items-center justify-between border-t border-border-subtle pt-5 text-xs text-ink-muted">
							<Link
								to="/"
								className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-ink-secondary transition-colors hover:text-ink"
							>
								<ArrowLeft className="size-3.5" />
								Return to Public Site
							</Link>
						</div>
					</div>
				</div>
			</motion.div>
		</div>
	);
}

export const Route = createFileRoute("/admin/login")({
	component: AdminLoginPage,
});
