import type * as React from "react";
import { cn } from "../lib/utils";

export function Input({
	className,
	type = "text",
	...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
	return (
		<input
			type={type}
			data-slot="input"
			className={cn(
				"flex min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-canvas px-3.5 py-2 text-base text-ink placeholder:text-ink-muted/70 transition-colors focus-visible:border-purple-brand disabled:cursor-not-allowed disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}
