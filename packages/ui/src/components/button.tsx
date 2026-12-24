import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "../lib/utils";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
	{
		variants: {
			variant: {
				default:
					"bg-purple-brand text-white shadow-sm hover:bg-purple-hover hover:-translate-y-0.5 active:translate-y-0",
				deep: "bg-ink text-white shadow-sm hover:bg-purple-brand hover:-translate-y-0.5 active:translate-y-0",
				pink: "bg-pink-brand text-ink shadow-sm hover:bg-pink-soft hover:-translate-y-0.5 active:translate-y-0",
				outline:
					"border border-border-strong bg-canvas text-ink hover:border-purple-brand hover:bg-blush/60",
				ghost: "text-ink hover:bg-subtle hover:text-purple-brand",
				link: "text-purple-brand underline-offset-4 hover:underline",
				destructive: "bg-[#991b1b] text-white shadow-xs hover:bg-[#7f1d1d]",
			},
			size: {
				default: "min-h-11 px-5 py-2.5",
				sm: "min-h-11 px-4 text-sm",
				lg: "min-h-12 px-7 text-base",
				icon: "size-11",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {
	asChild?: boolean;
}

export function Button({
	className,
	variant,
	size,
	asChild = false,
	type = "button",
	...props
}: ButtonProps) {
	const Comp = asChild ? Slot.Root : "button";
	return (
		<Comp
			type={asChild ? undefined : type}
			data-slot="button"
			className={cn(buttonVariants({ variant, size, className }))}
			{...props}
		/>
	);
}

export { buttonVariants };
