import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

export function DialogOverlay({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
	return (
		<DialogPrimitive.Overlay
			className={cn(
				"nachee-overlay fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs",
				className,
			)}
			{...props}
		/>
	);
}

export function DialogContent({
	className,
	children,
	showClose = true,
	style,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
	showClose?: boolean;
}) {
	const closeBtnRef = React.useRef<HTMLButtonElement | null>(null);
	const dragStartY = React.useRef<number | null>(null);
	const dragStartTime = React.useRef<number>(0);
	const [dragY, setDragY] = React.useState(0);
	const [dragging, setDragging] = React.useState(false);

	function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
		dragStartY.current = e.clientY;
		dragStartTime.current = Date.now();
		setDragging(true);
		e.currentTarget.setPointerCapture(e.pointerId);
	}

	function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
		if (!dragging || dragStartY.current === null) return;
		setDragY(Math.max(0, e.clientY - dragStartY.current));
	}

	function handlePointerEnd(e: React.PointerEvent<HTMLDivElement>) {
		if (!dragging || dragStartY.current === null) return;
		const delta = Math.max(0, e.clientY - dragStartY.current);
		const elapsed = Math.max(1, Date.now() - dragStartTime.current);
		const velocity = delta / elapsed;

		setDragging(false);
		dragStartY.current = null;
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}

		if (delta > 80 || (velocity > 0.45 && delta > 30)) {
			setDragY(0);
			closeBtnRef.current?.click();
		} else {
			setDragY(0);
		}
	}

	return (
		<DialogPortal>
			<DialogOverlay />
			<DialogPrimitive.Content
				style={{
					...style,
					...(dragY > 0
						? {
								transform: `translateY(${dragY}px)`,
								transition: dragging ? "none" : undefined,
							}
						: undefined),
				}}
				className={cn(
					"nachee-dialog-responsive fixed inset-x-0 bottom-0 z-50 grid max-h-[90svh] w-full gap-4 overflow-y-auto rounded-t-3xl border border-border-subtle bg-canvas p-6 pt-2 pb-safe shadow-2xl transition-transform duration-200 ease-out sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:pt-6",
					className,
				)}
				{...props}
			>
				{/* Mobile Native Drag Handle (sm:hidden) */}
				<div
					data-testid="dialog-drag-handle"
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerEnd}
					onPointerCancel={handlePointerEnd}
					className="flex w-full shrink-0 touch-none justify-center pb-1 pt-2 sm:hidden cursor-grab active:cursor-grabbing"
				>
					<span className="h-1.5 w-11 rounded-full bg-border-strong/70" />
				</div>

				{children}

				<DialogPrimitive.Close
					ref={closeBtnRef}
					aria-label="Close dialog"
					className={cn(
						"absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-blush hover:text-ink cursor-pointer",
						!showClose && "sr-only",
					)}
				>
					<X className="size-5" />
				</DialogPrimitive.Close>
			</DialogPrimitive.Content>
		</DialogPortal>
	);
}

export function DialogHeader({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn("flex flex-col gap-1.5 pr-10 text-left", className)}
			{...props}
		/>
	);
}

export function DialogTitle({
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

export function DialogDescription({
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

export function DialogFooter({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn(
				"flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
				className,
			)}
			{...props}
		/>
	);
}
