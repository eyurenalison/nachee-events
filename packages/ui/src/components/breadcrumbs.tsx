import { ChevronRight } from "lucide-react";
import type * as React from "react";
import { cn } from "../lib/utils";

export interface BreadcrumbItem {
	label: string;
	href?: string;
	renderLink?: (label: string) => React.ReactNode;
}

interface BreadcrumbsProps {
	items: readonly BreadcrumbItem[];
	className?: string;
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
	return (
		<nav aria-label="Breadcrumb" className={cn("text-sm", className)}>
			<ol className="flex flex-wrap items-center gap-1.5 text-ink-muted">
				{items.map((item, idx) => {
					const isLast = idx === items.length - 1;
					return (
						<li key={item.label} className="inline-flex items-center gap-1.5">
							{idx > 0 && (
								<ChevronRight
									className="size-3.5 text-ink-muted/70"
									aria-hidden="true"
								/>
							)}
							{isLast ? (
								<span
									aria-current="page"
									className="font-semibold text-purple-deep"
								>
									{item.label}
								</span>
							) : item.renderLink ? (
								item.renderLink(item.label)
							) : (
								<a
									href={item.href ?? "#"}
									className="hover:text-purple-brand hover:underline"
								>
									{item.label}
								</a>
							)}
						</li>
					);
				})}
			</ol>
		</nav>
	);
}
