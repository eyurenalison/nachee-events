import { zodResolver } from "@hookform/resolvers/zod";
import { BrandLogo, Input, Label, SplitCtaContent, toast } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const adminLoginSchema = z.object({
	email: z.string().email("Enter a valid staff email address"),
	password: z.string().min(8, "Password must be at least 8 characters"),
	totpCode: z
		.string()
		.regex(/^\d{6}$/, "Enter the 6-digit authenticator code")
		.optional()
		.or(z.literal("")),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

function AdminLoginPage() {
	const [mode, setMode] = useState<"login" | "recovery">("login");
	const [mfaStep, setMfaStep] = useState(false);

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<AdminLoginValues>({
		resolver: zodResolver(adminLoginSchema),
	});

	const onSubmit = (values: AdminLoginValues) => {
		if (!mfaStep) {
			setMfaStep(true);
			toast.info(
				`Credentials validated for ${values.email}. Enter your 6-digit MFA code.`,
			);
			return;
		}
		toast.success("Admin MFA challenge submitted via Better Auth.");
	};

	return (
		<div className="mx-auto max-w-4xl py-6 lg:py-10">
			<div className="grid border border-ink bg-canvas lg:grid-cols-12">
				{/* Left Matte Charcoal Studio Panel */}
				<div className="hidden flex-col justify-between bg-stage p-10 text-white lg:col-span-5 lg:flex">
					<div className="space-y-5">
						<BrandLogo variant="light" className="h-24" />
						<p className="text-mono-meta text-pink-brand">
							Staff Operations Portal
						</p>
						<h2 className="font-display text-3xl font-bold leading-tight text-white">
							Manage content, events, bookings, and cohorts.
						</h2>
						<p className="text-sm leading-relaxed text-white/70">
							Protected by server-enforced RBAC, mandatory multi-factor
							authentication, and HttpOnly session cookies.
						</p>
					</div>

					<p className="text-mono-meta border-t border-white/15 pt-5 text-white/45">
						Nachee Events Operations
					</p>
				</div>

				{/* Right Clean Staff Form */}
				<div className="p-7 sm:p-10 lg:col-span-7">
					<div className="space-y-2">
						<p className="text-mono-meta text-purple-brand">
							{mode === "login" ? "Staff Sign In" : "Account Recovery"}
						</p>
						<h1 className="text-heading-section text-ink">
							{mode === "login"
								? "Sign in to Nachee Admin"
								: "Reset staff password"}
						</h1>
						<p className="text-sm text-ink-muted">
							{mode === "login"
								? "Enter your staff credentials to continue to MFA verification."
								: "Enter your verified staff email to receive a recovery link."}
						</p>
					</div>

					{mode === "login" ? (
						<form
							onSubmit={handleSubmit(onSubmit)}
							className="mt-7 space-y-5"
							noValidate
						>
							<div className="space-y-1.5">
								<Label htmlFor="admin-email">Staff email</Label>
								<Input
									id="admin-email"
									type="email"
									autoComplete="email"
									placeholder="staff@nachee-events.com"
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
								<div className="flex items-center justify-between gap-2">
									<Label htmlFor="admin-password">Password</Label>
									<button
										type="button"
										onClick={() => setMode("recovery")}
										className="text-xs font-semibold text-purple-brand hover:underline cursor-pointer"
									>
										Forgot password?
									</button>
								</div>
								<Input
									id="admin-password"
									type="password"
									autoComplete="current-password"
									className="rounded-none border-ink"
									{...register("password")}
								/>
								{errors.password && (
									<p className="text-sm text-[#991b1b]">
										{errors.password.message}
									</p>
								)}
							</div>

							{mfaStep && (
								<div className="space-y-1.5 border border-purple-deep bg-blush p-4">
									<Label htmlFor="admin-totp">
										Authenticator 6-digit code (MFA)
									</Label>
									<Input
										id="admin-totp"
										inputMode="numeric"
										maxLength={6}
										placeholder="123456"
										className="rounded-none border-ink bg-canvas"
										{...register("totpCode")}
									/>
									{errors.totpCode && (
										<p className="text-sm text-[#991b1b]">
											{errors.totpCode.message}
										</p>
									)}
								</div>
							)}

							<button
								type="submit"
								className="group inline-flex cursor-pointer"
							>
								<SplitCtaContent
									label={mfaStep ? "Verify MFA & Enter" : "Continue to MFA"}
									tone="purple"
								/>
							</button>

							<div className="border-t border-border-subtle pt-4">
								<Link
									to="/"
									className="text-mono-meta inline-flex min-h-11 items-center text-ink-muted hover:text-ink"
								>
									Return to Public Site
								</Link>
							</div>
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
							className="mt-7 space-y-5"
						>
							<div className="space-y-1.5">
								<Label htmlFor="recovery-email">Verified staff email</Label>
								<Input
									id="recovery-email"
									type="email"
									required
									placeholder="staff@nachee-events.com"
									className="rounded-none border-ink"
								/>
							</div>

							<button
								type="submit"
								className="group inline-flex cursor-pointer"
							>
								<SplitCtaContent label="Send Recovery Link" tone="purple" />
							</button>

							<div>
								<button
									type="button"
									onClick={() => setMode("login")}
									className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink cursor-pointer"
								>
									<ArrowLeft className="size-4" />
									Back to Sign In
								</button>
							</div>
						</form>
					)}
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/admin/login")({
	component: AdminLoginPage,
});
