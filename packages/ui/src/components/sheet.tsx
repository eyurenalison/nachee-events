import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "../lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetPortal = DialogPrimitive.Portal;

export function SheetOverlay({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
	return (
		<DialogPrimitive.Overlay
			className={cn("fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs", className)}
			{...props}
		/>
	);
}

const sheetVariants = cva(
	"fixed z-50 flex flex-col gap-4 bg-canvas shadow-2xl transition ease-in-out",
	{
		variants: {
			side: {
				right:
					"inset-y-0 right-0 h-full w-full max-w-md border-l border-border-subtle",
				left: "inset-y-0 left-0 h-full w-full max-w-sm border-r border-border-subtle",
				bottom:
					"inset-x-0 bottom-0 max-h-[90svh] rounded-t-[var(--radius-band)] border-t border-border-subtle pb-safe",
				top: "inset-x-0 top-0 max-h-[90svh] rounded-b-[var(--radius-band)] border-b border-border-subtle",
			},
		},
		defaultVariants: {
			side: "right",
		},
	},
);

export function SheetContent({
	side = "right",
	className,
	children,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Content> &
	VariantProps<typeof sheetVariants>) {
	return (
		<SheetPortal>
			<SheetOverlay />
			<DialogPrimitive.Content
				className={cn(sheetVariants({ side }), className)}
				{...props}
			>
				{children}
				<DialogPrimitive.Close
					aria-label="Close panel"
					className="absolute right-3 top-3 inline-flex size-11 items-center justify-center rounded-[var(--radius-control)] text-ink-muted hover:bg-blush hover:text-ink cursor-pointer"
				>
					<X className="size-5" />
				</DialogPrimitive.Close>
			</DialogPrimitive.Content>
		</SheetPortal>
	);
}

export function SheetHeader({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn(
				"flex flex-col gap-1 border-b border-border-subtle px-5 py-4 pr-14",
				className,
			)}
			{...props}
		/>
	);
}

export function SheetTitle({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
	return (
		<DialogPrimitive.Title
			className={cn("text-heading-card text-purple-deep", className)}
			{...props}
		/>
	);
}

export function SheetDescription({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
	return (
		<DialogPrimitive.Description
			className={cn("text-sm text-ink-muted", className)}
			{...props}
		/>
	);
}
