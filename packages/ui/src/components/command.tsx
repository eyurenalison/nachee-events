import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import type * as React from "react";
import { cn } from "../lib/utils";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "./dialog";

export function Command({
	className,
	...props
}: React.ComponentProps<typeof CommandPrimitive>) {
	return (
		<CommandPrimitive
			className={cn(
				"flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-control)] bg-canvas text-ink",
				className,
			)}
			{...props}
		/>
	);
}

export function CommandDialog({
	title = "Quick search",
	description = "Search pages, modules, or actions",
	children,
	...props
}: React.ComponentProps<typeof Dialog> & {
	title?: string;
	description?: string;
}) {
	return (
		<Dialog {...props}>
			<DialogContent className="overflow-hidden p-0">
				<DialogTitle className="sr-only">{title}</DialogTitle>
				<DialogDescription className="sr-only">{description}</DialogDescription>
				<Command>{children}</Command>
			</DialogContent>
		</Dialog>
	);
}

export function CommandInput({
	className,
	...props
}: React.ComponentProps<typeof CommandPrimitive.Input>) {
	return (
		<div className="flex items-center border-b border-border-subtle px-3">
			<Search className="mr-2 size-4 shrink-0 text-ink-muted" />
			<CommandPrimitive.Input
				className={cn(
					"flex h-12 w-full bg-transparent py-3 text-base outline-none placeholder:text-ink-muted",
					className,
				)}
				{...props}
			/>
		</div>
	);
}

export function CommandList({
	className,
	...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
	return (
		<CommandPrimitive.List
			className={cn("max-h-80 overflow-y-auto p-2", className)}
			{...props}
		/>
	);
}

export function CommandEmpty(
	props: React.ComponentProps<typeof CommandPrimitive.Empty>,
) {
	return (
		<CommandPrimitive.Empty
			className="py-8 text-center text-sm text-ink-muted"
			{...props}
		/>
	);
}

export function CommandGroup({
	className,
	...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
	return (
		<CommandPrimitive.Group
			className={cn(
				"overflow-hidden p-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-muted",
				className,
			)}
			{...props}
		/>
	);
}

export function CommandItem({
	className,
	...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
	return (
		<CommandPrimitive.Item
			className={cn(
				"relative flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2 text-sm font-medium outline-none data-[selected=true]:bg-blush data-[selected=true]:text-purple-deep",
				className,
			)}
			{...props}
		/>
	);
}
