import { ChevronDown } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "../lib/utils";

export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({
	className,
	...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
	return (
		<AccordionPrimitive.Item
			className={cn("border-b border-border-subtle", className)}
			{...props}
		/>
	);
}

export function AccordionTrigger({
	className,
	children,
	...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
	return (
		<AccordionPrimitive.Header className="flex">
			<AccordionPrimitive.Trigger
				className={cn(
					"flex min-h-12 flex-1 items-center justify-between gap-4 py-4 text-left text-base font-semibold text-ink transition-colors hover:text-purple-brand cursor-pointer [&[data-state=open]>svg]:rotate-180",
					className,
				)}
				{...props}
			>
				{children}
				<ChevronDown className="size-5 shrink-0 text-purple-brand transition-transform duration-200" />
			</AccordionPrimitive.Trigger>
		</AccordionPrimitive.Header>
	);
}

export function AccordionContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>) {
	return (
		<AccordionPrimitive.Content
			className={cn("overflow-hidden text-base text-ink-secondary", className)}
			{...props}
		>
			<div className="pb-4 pt-0">{children}</div>
		</AccordionPrimitive.Content>
	);
}
