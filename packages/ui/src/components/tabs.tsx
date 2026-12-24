import { Tabs as TabsPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "../lib/utils";

export const Tabs = TabsPrimitive.Root;

export function TabsList({
	className,
	...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
	return (
		<TabsPrimitive.List
			className={cn(
				"inline-flex min-h-11 items-center gap-1 rounded-[var(--radius-control)] bg-subtle p-1 text-ink-muted",
				className,
			)}
			{...props}
		/>
	);
}

export function TabsTrigger({
	className,
	...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
	return (
		<TabsPrimitive.Trigger
			className={cn(
				"inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-[calc(var(--radius-control)-2px)] px-4 py-2 text-sm font-semibold transition-all cursor-pointer data-[state=active]:bg-canvas data-[state=active]:text-purple-deep data-[state=active]:shadow-xs",
				className,
			)}
			{...props}
		/>
	);
}

export function TabsContent({
	className,
	...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
	return <TabsPrimitive.Content className={cn("mt-4", className)} {...props} />;
}
