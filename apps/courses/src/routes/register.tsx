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
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";

const ACCOUNT_BENEFITS = [
	"Enroll in structured Nachee Events & Baking cohorts",
	"Stream private HD studio lessons with captions & resume",
	"Receive verified PDF certificates on completion",
] as const;

function LearnerRegisterPage() {
	const [submitted, setSubmitted] = useState(false);

	return (
		<div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
			<div className="grid overflow-hidden rounded-3xl border border-border-subtle bg-canvas shadow-sm lg:grid-cols-12">
				{/* Left Editorial Studio Panel (Desktop) */}
				<div className="hidden flex-col justify-between bg-[#160b24] p-10 text-white lg:col-span-5 lg:flex">
					<div>
						<BrandLogo variant="light" className="h-24" />
						<h2 className="font-heading mt-6 text-3xl font-semibold leading-tight text-white">
							Start learning with Nachee Events.
						</h2>
						<ul className="mt-6 space-y-3 text-sm text-white/80">
							{ACCOUNT_BENEFITS.map((benefit) => (
								<li key={benefit} className="flex items-start gap-2.5">
									<Check
										className="mt-0.5 size-4 shrink-0 text-pink-brand"
										aria-hidden="true"
									/>
									<span>{benefit}</span>
								</li>
							))}
						</ul>
					</div>

					<div className="mt-8 overflow-hidden rounded-2xl border border-white/15">
						<img
							src="/images/course-wedding.jpg"
							alt="Nachee Events luxury event production"
							className="aspect-4/3 w-full object-cover"
						/>
					</div>
				</div>

				{/* Right Clean Registration Form */}
				<div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
					<div className="mx-auto w-full max-w-md">
						<div className="space-y-2">
							<h1 className="font-heading text-2xl font-semibold text-ink sm:text-3xl">
								Create your account
							</h1>
							<p className="text-sm text-ink-muted">
								Set up your learner profile to join upcoming Nachee cohorts.
							</p>
						</div>

						{submitted ? (
							<Alert variant="success" className="mt-8">
								<AlertTitle>Check your email to verify your account</AlertTitle>
								<AlertDescription>
									We sent a verification link to your inbox. Once confirmed,
									sign in to enroll in any open cohort.
								</AlertDescription>
							</Alert>
						) : (
							<form
								onSubmit={(e) => {
									e.preventDefault();
									setSubmitted(true);
									toast.success(
										"Registration submitted to Better Auth verification flow.",
									);
								}}
								className="mt-8 space-y-5"
							>
								<div className="space-y-1.5">
									<Label htmlFor="reg-name">Full name</Label>
									<Input
										id="reg-name"
										autoComplete="name"
										required
										placeholder="Your full name"
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="reg-email">Email address</Label>
									<Input
										id="reg-email"
										type="email"
										autoComplete="email"
										required
										placeholder="you@example.com"
									/>
								</div>

								<div className="space-y-1.5">
									<Label htmlFor="reg-password">Password</Label>
									<Input
										id="reg-password"
										type="password"
										autoComplete="new-password"
										placeholder="At least 8 characters"
										minLength={8}
										required
									/>
								</div>

								<Button
									type="submit"
									size="lg"
									className="w-full rounded-full bg-[#160b24] text-white hover:bg-purple-brand"
								>
									<span>Create Account</span>
									<ArrowRight className="size-4" />
								</Button>
							</form>
						)}

						<p className="mt-6 text-center text-sm text-ink-muted">
							Already have an account?{" "}
							<Link
								to="/login"
								className="font-semibold text-purple-brand hover:underline"
							>
								Sign in
							</Link>
						</p>
					</div>
				</div>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/register")({
	component: LearnerRegisterPage,
});
