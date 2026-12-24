import type * as React from "react";
import { cn } from "../lib/utils";

export function Skeleton({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			data-slot="skeleton"
			aria-hidden="true"
			className={cn(
				"animate-pulse rounded-[var(--radius-control)] bg-lavender/70",
				className,
			)}
			{...props}
		/>
	);
}
