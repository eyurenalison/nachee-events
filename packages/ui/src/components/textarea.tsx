import type * as React from "react";
import { cn } from "../lib/utils";

export function Textarea({
	className,
	...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
	return (
		<textarea
			data-slot="textarea"
			className={cn(
				"flex min-h-28 w-full rounded-[var(--radius-control)] border border-border-strong bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition-colors focus-visible:border-purple-brand disabled:cursor-not-allowed disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}
