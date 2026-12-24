import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../lib/utils";

const alertVariants = cva(
	"relative w-full rounded-[var(--radius-control)] border p-4 text-sm [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg+div]:pl-7",
	{
		variants: {
			variant: {
				default: "border-border-subtle bg-subtle text-ink",
				info: "border-purple-brand/30 bg-lavender/40 text-purple-deep",
				success: "border-[#166534]/25 bg-[#ecfdf5] text-[#166534]",
				warning: "border-[#92400e]/25 bg-[#fffbeb] text-[#92400e]",
				destructive: "border-[#991b1b]/25 bg-[#fef2f2] text-[#991b1b]",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

export function Alert({
	className,
	variant,
	...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
	return (
		<div
			role="alert"
			data-slot="alert"
			className={cn(alertVariants({ variant }), className)}
			{...props}
		/>
	);
}

export function AlertTitle({
	className,
	...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
	return (
		<h5
			className={cn(
				"mb-1 font-semibold leading-snug tracking-tight",
				className,
			)}
			{...props}
		/>
	);
}

export function AlertDescription({
	className,
	...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
	return <div className={cn("text-sm opacity-90", className)} {...props} />;
}
