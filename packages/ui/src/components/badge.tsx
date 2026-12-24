import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../lib/utils";

const badgeVariants = cva(
	"inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-colors",
	{
		variants: {
			variant: {
				default: "bg-lavender text-purple-deep",
				purple: "bg-purple-brand text-white",
				pink: "bg-pink-soft text-ink",
				outline: "border border-border-strong text-ink bg-canvas",
				success: "bg-[#ecfdf5] text-[#166534]",
				warning: "bg-[#fffbeb] text-[#92400e]",
				danger: "bg-[#fef2f2] text-[#991b1b]",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

export interface BadgeProps
	extends React.HTMLAttributes<HTMLSpanElement>,
		VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
	return (
		<span
			data-slot="badge"
			className={cn(badgeVariants({ variant }), className)}
			{...props}
		/>
	);
}

export { badgeVariants };
