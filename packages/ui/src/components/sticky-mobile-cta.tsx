import type * as React from "react";
import { cn } from "../lib/utils";

interface StickyMobileCtaProps {
	label: string;
	sublabel?: string;
	action: React.ReactNode;
	className?: string;
}

/**
 * Context-aware sticky bottom mobile bar (safe-area aware, hidden on desktop).
 * Keeps primary booking and registration actions within thumb reach on mobile.
 */
export function StickyMobileCta({
	label,
	sublabel,
	action,
	className,
}: StickyMobileCtaProps) {
	return (
		<div
			data-slot="sticky-mobile-cta"
			className={cn(
				"fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-canvas/95 px-4 pt-3 pb-safe shadow-lg backdrop-blur-md lg:hidden",
				className,
			)}
		>
			<div className="mx-auto flex max-w-xl items-center justify-between gap-3">
				<div className="min-w-0">
					<p className="truncate text-sm font-bold text-purple-deep">{label}</p>
					{sublabel && (
						<p className="truncate text-xs text-ink-muted">{sublabel}</p>
					)}
				</div>
				<div className="shrink-0">{action}</div>
			</div>
		</div>
	);
}
