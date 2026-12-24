import {
	AlertTriangle,
	CheckCircle2,
	Clock,
	Inbox,
	Lock,
	RefreshCw,
} from "lucide-react";
import type * as React from "react";
import { cn } from "../lib/utils";
import { Button } from "./button";
import { Skeleton } from "./skeleton";

export type StateVariant =
	"loading" | "empty" | "error" | "denied" | "pending" | "success";

interface StateViewProps {
	variant: StateVariant;
	title?: string;
	description?: string;
	actionLabel?: string;
	onAction?: () => void;
	className?: string;
	children?: React.ReactNode;
}

const ICONS: Record<Exclude<StateVariant, "loading">, React.ReactNode> = {
	empty: <Inbox className="size-7 text-purple-brand" aria-hidden="true" />,
	error: <AlertTriangle className="size-7 text-[#991b1b]" aria-hidden="true" />,
	denied: <Lock className="size-7 text-purple-deep" aria-hidden="true" />,
	pending: <Clock className="size-7 text-[#92400e]" aria-hidden="true" />,
	success: (
		<CheckCircle2 className="size-7 text-[#166534]" aria-hidden="true" />
	),
};

export function StateView({
	variant,
	title,
	description,
	actionLabel,
	onAction,
	className,
	children,
}: StateViewProps) {
	if (variant === "loading") {
		return (
			<output
				aria-busy="true"
				aria-label={title ?? "Loading content"}
				className={cn("grid gap-4 p-6", className)}
			>
				<Skeleton className="h-8 w-2/3 max-w-sm" />
				<Skeleton className="h-4 w-full max-w-xl" />
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-40 rounded-[var(--radius-card)]" />
					<Skeleton className="h-40 rounded-[var(--radius-card)]" />
					<Skeleton className="h-40 rounded-[var(--radius-card)]" />
				</div>
			</output>
		);
	}

	return (
		<div
			role={variant === "error" ? "alert" : "status"}
			className={cn(
				"flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-border-subtle bg-subtle px-6 py-12 text-center",
				className,
			)}
		>
			<div className="mb-4 flex size-14 items-center justify-center rounded-full bg-canvas shadow-xs">
				{ICONS[variant]}
			</div>
			{title && <h2 className="text-heading-card text-purple-deep">{title}</h2>}
			{description && (
				<p className="mt-2 max-w-md text-base text-ink-muted">{description}</p>
			)}
			{children && <div className="mt-4">{children}</div>}
			{actionLabel && onAction && (
				<Button onClick={onAction} className="mt-6">
					{variant === "error" && <RefreshCw className="size-4" />}
					{actionLabel}
				</Button>
			)}
		</div>
	);
}
