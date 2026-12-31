import { BrandLogo, Input, Label, toast } from "@nachee/ui";
import {
	createFileRoute,
	Link,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	AlertTriangle,
	ArrowRight,
	Check,
	Circle,
	Eye,
	EyeOff,
	Loader2,
	Lock,
	Mail,
	ShieldCheck,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";

interface VerifiedInvite {
	valid: boolean;
	name: string;
	email: string;
	roleCode: string;
	expiresAt: string;
}

function evaluatePassword(password: string) {
	const rules = [
		{ id: "len", label: "At least 8 characters", met: password.length >= 8 },
		{
			id: "upper",
			label: "One uppercase letter (A–Z)",
			met: /[A-Z]/.test(password),
		},
		{
			id: "lower",
			label: "One lowercase letter (a–z)",
			met: /[a-z]/.test(password),
		},
		{
			id: "num_sym",
			label: "One number or symbol",
			met: /[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password),
		},
	];
	const metCount = rules.filter((r) => r.met).length;
	const score =
		password.length === 0
			? 0
			: metCount <= 1
				? 1
				: metCount === 2
					? 2
					: metCount === 3
						? 3
						: 4;
	const labels = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;
	const colors = [
		"bg-border-subtle",
		"bg-rose-500",
		"bg-amber-500",
		"bg-purple-brand",
		"bg-emerald-600",
	] as const;

	return {
		rules,
		score,
		label: labels[score],
		barColor: colors[score],
		isAcceptable: rules.every((r) => r.met),
	};
}

function formatRoleLabel(roleCode: string): string {
	return roleCode
		.split("_")
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}

function AcceptStaffInvitePage() {
	const navigate = useNavigate();
	const searchStr = useRouterState({
		select: (state) => state.location.searchStr,
	});
	const token = new URLSearchParams(searchStr).get("token")?.trim() ?? "";

	const [loading, setLoading] = useState(true);
	const [invite, setInvite] = useState<VerifiedInvite | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);

	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	useEffect(() => {
		if (!token) {
			setLoadError("Missing invitation token. Check your email link.");
			setLoading(false);
			return;
		}
		let active = true;
		setLoading(true);
		apiFetch<VerifiedInvite>(`/v1/staff-invites/${encodeURIComponent(token)}`)
			.then((data) => {
				if (!active) return;
				setInvite(data);
			})
			.catch((err) => {
				if (!active) return;
				setLoadError(
					err instanceof Error
						? err.message
						: "This invitation link is invalid or has expired.",
				);
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [token]);

	const strength = useMemo(() => evaluatePassword(password), [password]);
	const passwordsMatch =
		confirmPassword.length > 0 && password === confirmPassword;

	async function handleSubmit(e: FormEvent) {
		e.preventDefault();
		setSubmitError(null);
		if (!strength.isAcceptable) {
			setSubmitError("Please meet all password strength requirements.");
			return;
		}
		if (!passwordsMatch) {
			setSubmitError("Passwords do not match.");
			return;
		}
		setSubmitting(true);
		try {
			await apiFetch("/v1/staff-invites/accept", {
				method: "POST",
				body: JSON.stringify({ token, password }),
			});
			toast.success("Staff account activated! You can now sign in.");
			void navigate({ to: "/admin/login", replace: true });
		} catch (err) {
			const msg =
				err instanceof Error
					? err.message
					: "Unable to activate your account. Please request a fresh invite.";
			setSubmitError(msg);
			toast.error(msg);
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className="flex min-h-svh items-center justify-center bg-editorial px-4 py-10">
			<div className="w-full max-w-lg overflow-hidden rounded-3xl border border-border-subtle bg-canvas shadow-xl">
				<div className="bg-[#160b24] px-8 py-7 text-white">
					<BrandLogo variant="lockup-light" />
					<p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-pink-brand">
						Staff Onboarding
					</p>
					<h1 className="font-heading mt-1 text-2xl font-bold text-white">
						Activate Your Admin Account
					</h1>
				</div>

				<div className="p-8">
					{loading ? (
						<div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-muted">
							<Loader2 className="size-4 animate-spin text-purple-brand" />
							<span>Verifying your invitation link…</span>
						</div>
					) : loadError || !invite ? (
						<div className="space-y-4 text-center">
							<div className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
								<AlertTriangle className="size-6" />
							</div>
							<h2 className="font-heading text-lg font-bold text-ink">
								Invitation Link Unavailable
							</h2>
							<p className="text-sm text-ink-secondary">
								{loadError ||
									"This invitation link is invalid or has already been used."}
							</p>
							<Link
								to="/admin/login"
								className="inline-flex min-h-11 items-center rounded-full bg-[#160b24] px-6 text-sm font-semibold text-white hover:bg-purple-brand"
							>
								Go to Admin Sign In
							</Link>
						</div>
					) : (
						<form onSubmit={handleSubmit} className="space-y-5" noValidate>
							{/* Locked Invited Identity Summary */}
							<div className="rounded-2xl border border-border-subtle bg-editorial/50 p-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div>
										<p className="text-sm font-bold text-ink">{invite.name}</p>
										<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
											<Mail className="size-3.5 text-purple-brand" />
											{invite.email}
										</p>
									</div>
									<span className="inline-flex items-center gap-1 rounded-full bg-blush px-3 py-1 font-mono text-[11px] font-semibold text-purple-deep">
										<ShieldCheck className="size-3.5" />
										{formatRoleLabel(invite.roleCode)}
									</span>
								</div>
							</div>

							{submitError && (
								<div
									role="alert"
									className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
								>
									{submitError}
								</div>
							)}

							<div className="space-y-1.5">
								<Label htmlFor="invite-password">Create Password</Label>
								<div className="relative">
									<Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
									<Input
										id="invite-password"
										type={showPassword ? "text" : "password"}
										autoComplete="new-password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										placeholder="Choose a strong password"
										className="h-12 rounded-xl pl-10 pr-11"
									/>
									<button
										type="button"
										onClick={() => setShowPassword((v) => !v)}
										aria-label={
											showPassword ? "Hide password" : "Show password"
										}
										className="absolute right-2 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:text-ink"
									>
										{showPassword ? (
											<EyeOff className="size-4" />
										) : (
											<Eye className="size-4" />
										)}
									</button>
								</div>

								{/* 4-Bar Strength Meter */}
								{password.length > 0 && (
									<div className="space-y-2 pt-1">
										<div className="flex items-center justify-between text-xs">
											<span className="text-ink-muted">Password strength</span>
											<span className="font-semibold text-ink">
												{strength.label}
											</span>
										</div>
										<div className="grid grid-cols-4 gap-1.5">
											{[1, 2, 3, 4].map((bar) => (
												<div
													key={bar}
													className={`h-1.5 rounded-full transition-colors ${
														strength.score >= bar
															? strength.barColor
															: "bg-border-subtle"
													}`}
												/>
											))}
										</div>
										<ul className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
											{strength.rules.map((r) => (
												<li
													key={r.id}
													className={`flex items-center gap-1.5 ${
														r.met ? "text-emerald-700" : "text-ink-muted"
													}`}
												>
													{r.met ? (
														<Check className="size-3 shrink-0" />
													) : (
														<Circle className="size-3 shrink-0" />
													)}
													<span>{r.label}</span>
												</li>
											))}
										</ul>
									</div>
								)}
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="invite-confirm">Confirm Password</Label>
								<div className="relative">
									<Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
									<Input
										id="invite-confirm"
										type={showConfirm ? "text" : "password"}
										autoComplete="new-password"
										value={confirmPassword}
										onChange={(e) => setConfirmPassword(e.target.value)}
										placeholder="Re-enter your password"
										className="h-12 rounded-xl pl-10 pr-11"
									/>
									<button
										type="button"
										onClick={() => setShowConfirm((v) => !v)}
										aria-label={showConfirm ? "Hide password" : "Show password"}
										className="absolute right-2 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:text-ink"
									>
										{showConfirm ? (
											<EyeOff className="size-4" />
										) : (
											<Eye className="size-4" />
										)}
									</button>
								</div>
								{passwordsMatch && (
									<p className="flex items-center gap-1 text-xs font-medium text-emerald-700">
										<Check className="size-3.5" /> Passwords match
									</p>
								)}
							</div>

							<button
								type="submit"
								disabled={submitting}
								className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#160b24] px-6 text-sm font-semibold text-white transition-colors hover:bg-purple-brand disabled:opacity-60"
							>
								{submitting ? (
									<>
										<Loader2 className="size-4 animate-spin" />
										<span>Activating Account…</span>
									</>
								) : (
									<>
										<span>Set Password &amp; Activate Account</span>
										<ArrowRight className="size-4" />
									</>
								)}
							</button>
						</form>
					)}
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/admin/accept-invite")({
	component: AcceptStaffInvitePage,
});
