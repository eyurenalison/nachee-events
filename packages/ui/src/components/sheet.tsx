import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";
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
			className={cn(
				"nachee-overlay fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs",
				className,
			)}
			{...props}
		/>
	);
}

const sheetVariants = cva(
	"fixed z-50 flex flex-col gap-4 bg-canvas shadow-2xl transition-transform duration-200 ease-out",
	{
		variants: {
			side: {
				right:
					"nachee-sheet-right inset-y-0 right-0 h-full w-full max-w-md border-l border-border-subtle",
				left: "nachee-sheet-left inset-y-0 left-0 h-full w-full max-w-sm border-r border-border-subtle",
				bottom:
					"nachee-sheet-bottom inset-x-0 bottom-0 max-h-[90svh] rounded-t-3xl border-t border-border-subtle pb-safe",
				top: "inset-x-0 top-0 max-h-[90svh] rounded-b-3xl border-b border-border-subtle",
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
	style,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Content> &
	VariantProps<typeof sheetVariants>) {
	const closeBtnRef = React.useRef<HTMLButtonElement | null>(null);
	const dragStartY = React.useRef<number | null>(null);
	const dragStartTime = React.useRef<number>(0);
	const [dragY, setDragY] = React.useState(0);
	const [dragging, setDragging] = React.useState(false);

	const isBottom = side === "bottom";

	function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
		if (!isBottom) return;
		dragStartY.current = e.clientY;
		dragStartTime.current = Date.now();
		setDragging(true);
		e.currentTarget.setPointerCapture(e.pointerId);
	}

	function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
		if (!dragging || dragStartY.current === null) return;
		const delta = Math.max(0, e.clientY - dragStartY.current);
		setDragY(delta);
	}

	function handlePointerEnd(e: React.PointerEvent<HTMLDivElement>) {
		if (!dragging || dragStartY.current === null) return;
		const delta = Math.max(0, e.clientY - dragStartY.current);
		const elapsed = Math.max(1, Date.now() - dragStartTime.current);
		const velocity = delta / elapsed; // px/ms

		setDragging(false);
		dragStartY.current = null;
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}

		// Dismiss if dragged down > 85px or flicked quickly downward
		if (delta > 85 || (velocity > 0.45 && delta > 30)) {
			setDragY(0);
			closeBtnRef.current?.click();
		} else {
			setDragY(0);
		}
	}

	return (
		<SheetPortal>
			<SheetOverlay />
			<DialogPrimitive.Content
				style={{
					...style,
					...(isBottom && dragY > 0
						? {
								transform: `translateY(${dragY}px)`,
								transition: dragging ? "none" : undefined,
							}
						: undefined),
				}}
				className={cn(sheetVariants({ side }), className)}
				{...props}
			>
				{isBottom && (
					<div
						data-testid="sheet-drag-handle"
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerEnd}
						onPointerCancel={handlePointerEnd}
						className="flex w-full shrink-0 touch-none flex-col items-center pb-1 pt-3 cursor-grab active:cursor-grabbing"
					>
						<span className="h-1.5 w-11 rounded-full bg-border-strong/70" />
					</div>
				)}
				{children}
				<DialogPrimitive.Close
					ref={closeBtnRef}
					aria-label="Close panel"
					className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-blush hover:text-ink cursor-pointer"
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
				"flex flex-col gap-1 border-b border-border-subtle px-5 py-3.5 pr-14",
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
