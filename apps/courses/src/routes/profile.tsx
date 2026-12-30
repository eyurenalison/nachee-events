import {
	Button,
	ConfirmDialog,
	Input,
	Label,
	Textarea,
	toast,
} from "@nachee/ui";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	CheckCircle2,
	CreditCard,
	Lock,
	Monitor,
	Save,
	ShieldCheck,
	SlidersHorizontal,
	User,
} from "lucide-react";
import { useState } from "react";
import { useLearnerAuthStore } from "@/stores/learner-auth-store";
import { usePlayerPreferencesStore } from "@/stores/player-preferences-store";

function ProfilePage() {
	const { learner, updateProfile, signOut } = useLearnerAuthStore();
	const { playbackRate, captionsEnabled, setPlaybackRate, setCaptionsEnabled } =
		usePlayerPreferencesStore();
	const navigate = useNavigate();

	const [name, setName] = useState(learner?.name ?? "Adaora Nwosu");
	const [phone, setPhone] = useState(learner?.phone ?? "+234 809 555 0142");
	const [location, setLocation] = useState(
		learner?.location ?? "Lagos, Nigeria",
	);
	const [bio, setBio] = useState(
		learner?.bio ?? "Boutique wedding coordinator & pastry enthusiast.",
	);
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [revokeModalOpen, setRevokeModalOpen] = useState(false);

	if (!learner) {
		return (
			<div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
				<div className="rounded-3xl border border-border-subtle bg-canvas p-10 shadow-sm">
					<div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#f3eff8] text-purple-deep">
						<Lock className="size-6" />
					</div>
					<h1 className="font-heading mt-5 text-2xl font-bold text-ink">
						Sign in to view your Profile
					</h1>
					<p className="mt-2 text-sm text-ink-secondary">
						Manage your learner details, playback settings, security, and
						enrollment receipts once signed in.
					</p>
					<div className="mt-6 flex flex-wrap items-center justify-center gap-3">
						<Button
							type="button"
							variant="deep"
							onClick={() => void navigate({ to: "/login" })}
						>
							Sign In
						</Button>
						<Button
							type="button"
							variant="outline"
							onClick={() => void navigate({ to: "/register" })}
						>
							Create Account
						</Button>
					</div>
				</div>
			</div>
		);
	}

	function handleSaveProfile(e: React.FormEvent) {
		e.preventDefault();
		updateProfile({ name, phone, location, bio });
		toast.success("Profile details saved.");
	}

	function handlePasswordUpdate(e: React.FormEvent) {
		e.preventDefault();
		if (newPassword.length < 8) {
			toast.error("New password must be at least 8 characters.");
			return;
		}
		setCurrentPassword("");
		setNewPassword("");
		toast.success("Password updated successfully.");
	}

	return (
		<div className="min-h-svh bg-[#f5f3f8] pb-20">
			{/* Top Identity Banner */}
			<section className="border-b border-border-subtle bg-canvas px-4 py-8 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-5xl">
					<Link
						to="/dashboard"
						className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-brand hover:underline"
					>
						<ArrowLeft className="size-3.5" />
						Back to My Learning
					</Link>

					<div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
						<div className="flex items-center gap-4">
							<div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-[#160b24] font-heading text-xl font-bold text-pink-brand">
								{learner.initials}
							</div>
							<div>
								<div className="flex flex-wrap items-center gap-2">
									<h1 className="font-heading text-2xl font-bold text-ink">
										{learner.name}
									</h1>
									<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
										<CheckCircle2 className="size-3" />
										Verified Learner
									</span>
								</div>
								<p className="mt-0.5 text-sm text-ink-muted">{learner.email}</p>
							</div>
						</div>

						<Button
							type="button"
							variant="outline"
							onClick={() => {
								signOut();
								void navigate({ to: "/" });
							}}
						>
							Sign Out
						</Button>
					</div>
				</div>
			</section>

			{/* Main 2-Column Profile & Preferences Studio */}
			<div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
				<div className="grid gap-6 lg:grid-cols-12">
					{/* Left Column: Personal Info & Security */}
					<div className="space-y-6 lg:col-span-7">
						<form
							onSubmit={handleSaveProfile}
							className="space-y-5 rounded-2xl border border-border-subtle bg-canvas p-6"
						>
							<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
								<User className="size-4 text-purple-brand" />
								<h2 className="text-base font-bold text-ink">
									Personal Details
								</h2>
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="prof-name">Full Name</Label>
									<Input
										id="prof-name"
										value={name}
										onChange={(e) => setName(e.target.value)}
										required
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="prof-email">Email Address</Label>
									<Input
										id="prof-email"
										value={learner.email}
										disabled
										className="bg-editorial/60 text-ink-muted"
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="prof-phone">Phone Number</Label>
									<Input
										id="prof-phone"
										value={phone}
										onChange={(e) => setPhone(e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="prof-loc">Location</Label>
									<Input
										id="prof-loc"
										value={location}
										onChange={(e) => setLocation(e.target.value)}
									/>
								</div>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="prof-bio">Short Bio</Label>
								<Textarea
									id="prof-bio"
									rows={3}
									value={bio}
									onChange={(e) => setBio(e.target.value)}
								/>
							</div>

							<div className="flex justify-end">
								<Button type="submit" variant="deep">
									<Save className="mr-1.5 size-4" />
									Save Profile
								</Button>
							</div>
						</form>

						{/* Security & Password */}
						<form
							onSubmit={handlePasswordUpdate}
							className="space-y-4 rounded-2xl border border-border-subtle bg-canvas p-6"
						>
							<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
								<ShieldCheck className="size-4 text-purple-brand" />
								<h2 className="text-base font-bold text-ink">
									Password &amp; Security
								</h2>
							</div>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="cur-pw">Current Password</Label>
									<Input
										id="cur-pw"
										type="password"
										value={currentPassword}
										onChange={(e) => setCurrentPassword(e.target.value)}
										placeholder="••••••••"
										required
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="new-pw">New Password</Label>
									<Input
										id="new-pw"
										type="password"
										value={newPassword}
										onChange={(e) => setNewPassword(e.target.value)}
										placeholder="At least 8 characters"
										required
									/>
								</div>
							</div>

							<div className="flex justify-end">
								<Button type="submit" variant="outline">
									Update Password
								</Button>
							</div>
						</form>
					</div>

					{/* Right Column: Playback Preferences, Active Session & Receipts */}
					<div className="space-y-6 lg:col-span-5">
						<section className="space-y-4 rounded-2xl border border-border-subtle bg-canvas p-6">
							<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
								<SlidersHorizontal className="size-4 text-purple-brand" />
								<h2 className="text-base font-bold text-ink">
									Video Player Preferences
								</h2>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="playbackRate">Default Playback Speed</Label>
								<select
									id="playbackRate"
									value={playbackRate}
									onChange={(e) => setPlaybackRate(Number(e.target.value))}
									className="h-10 w-full rounded-lg border border-border-subtle bg-canvas px-3 text-sm text-ink"
								>
									<option value={0.75}>0.75x</option>
									<option value={1}>1.0x (Normal)</option>
									<option value={1.25}>1.25x</option>
									<option value={1.5}>1.5x</option>
									<option value={1.75}>1.75x</option>
								</select>
							</div>

							<label className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-editorial/40 p-3.5 text-sm font-medium text-ink cursor-pointer">
								<span>Show English captions (WebVTT) by default</span>
								<input
									type="checkbox"
									checked={captionsEnabled}
									onChange={(e) => setCaptionsEnabled(e.target.checked)}
									className="size-4 accent-purple-deep"
								/>
							</label>
						</section>

						{/* Active Device Session */}
						<section className="space-y-4 rounded-2xl border border-border-subtle bg-canvas p-6">
							<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
								<Monitor className="size-4 text-purple-brand" />
								<h2 className="text-base font-bold text-ink">
									Active Learning Device
								</h2>
							</div>
							<p className="text-xs leading-relaxed text-ink-secondary">
								To protect course videos, one active learning session is
								permitted at a time. You can transfer to a new device anytime
								with email verification.
							</p>
							<div className="flex items-center justify-between rounded-xl border border-border-subtle bg-editorial/40 p-3.5 text-xs">
								<div>
									<p className="font-semibold text-ink">Current Web Browser</p>
									<p className="text-ink-muted">Active now · Lagos, NG</p>
								</div>
								<span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
									ACTIVE
								</span>
							</div>
							<Button
								type="button"
								size="sm"
								variant="outline"
								className="w-full"
								onClick={() => setRevokeModalOpen(true)}
							>
								Reset Other Sessions
							</Button>
						</section>

						{/* Enrollment Receipts */}
						<section className="space-y-3 rounded-2xl border border-border-subtle bg-canvas p-6">
							<div className="flex items-center gap-2 border-b border-border-subtle pb-3">
								<CreditCard className="size-4 text-purple-brand" />
								<h2 className="text-base font-bold text-ink">
									Enrollment Receipts
								</h2>
							</div>
							<div className="rounded-xl border border-border-subtle bg-editorial/40 p-3.5 text-xs">
								<div className="flex items-center justify-between">
									<p className="font-semibold text-ink">Spring 2027 Cohort</p>
									<span className="font-mono font-bold text-purple-deep">
										₦250,000
									</span>
								</div>
								<p className="mt-1 font-mono text-[11px] text-ink-muted">
									Paid · Ref: PSK-2027-0142
								</p>
							</div>
						</section>
					</div>
				</div>
			</div>

			<ConfirmDialog
				open={revokeModalOpen}
				onOpenChange={setRevokeModalOpen}
				title="Reset Other Learning Sessions?"
				description="Any other browser signed into your learning account will be signed out immediately. Your current browser remains active."
				confirmLabel="Reset Sessions"
				onConfirm={() => {
					toast.success("All other learning sessions have been signed out.");
					setRevokeModalOpen(false);
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/profile")({
	component: ProfilePage,
});
