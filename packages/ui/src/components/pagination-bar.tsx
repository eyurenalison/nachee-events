import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export interface PaginationBarProps {
	page: number;
	totalItems: number;
	pageSize: number;
	onPageChange: (nextPage: number) => void;
	onPageSizeChange?: (nextSize: number) => void;
	pageSizeOptions?: readonly number[];
	itemLabel?: string;
}

export function usePagination<T>(items: readonly T[], initialPageSize = 10) {
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(initialPageSize);

	const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
	const safePage = Math.min(page, totalPages);

	useEffect(() => {
		if (page > totalPages) {
			setPage(totalPages);
		}
	}, [page, totalPages]);

	const pageItems = useMemo(() => {
		const start = (safePage - 1) * pageSize;
		return items.slice(start, start + pageSize);
	}, [items, safePage, pageSize]);

	return {
		page: safePage,
		setPage,
		pageSize,
		setPageSize: (nextSize: number) => {
			setPageSize(nextSize);
			setPage(1);
		},
		totalPages,
		totalItems: items.length,
		pageItems,
	};
}

function getVisiblePages(
	current: number,
	total: number,
): Array<number | "left-ellipsis" | "right-ellipsis"> {
	if (total <= 5) {
		return Array.from({ length: total }, (_, i) => i + 1);
	}
	const pages: Array<number | "left-ellipsis" | "right-ellipsis"> = [1];
	if (current > 3) pages.push("left-ellipsis");
	const start = Math.max(2, current - 1);
	const end = Math.min(total - 1, current + 1);
	for (let p = start; p <= end; p++) {
		pages.push(p);
	}
	if (current < total - 2) pages.push("right-ellipsis");
	pages.push(total);
	return pages;
}

export function PaginationBar({
	page,
	totalItems,
	pageSize,
	onPageChange,
	onPageSizeChange,
	pageSizeOptions = [6, 10, 15, 25],
	itemLabel = "items",
}: PaginationBarProps) {
	const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
	const safePage = Math.min(Math.max(1, page), totalPages);
	const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
	const endIdx = Math.min(safePage * pageSize, totalItems);
	const visiblePages = getVisiblePages(safePage, totalPages);

	return (
		<nav
			aria-label="Pagination"
			className="flex flex-col items-center justify-between gap-3 border-t border-border-subtle bg-canvas px-4 py-3 sm:flex-row"
		>
			<div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
				<span>
					Showing{" "}
					<strong className="font-semibold text-ink">
						{startIdx}–{endIdx}
					</strong>{" "}
					of <strong className="font-semibold text-ink">{totalItems}</strong>{" "}
					{itemLabel}
				</span>

				{onPageSizeChange && (
					<label className="inline-flex items-center gap-1.5">
						<span>Per page:</span>
						<select
							aria-label="Items per page"
							value={pageSize}
							onChange={(e) => onPageSizeChange(Number(e.target.value))}
							className="min-h-9 border border-border-subtle bg-canvas px-2 text-xs font-medium text-ink"
						>
							{pageSizeOptions.map((opt) => (
								<option key={opt} value={opt}>
									{opt}
								</option>
							))}
						</select>
					</label>
				)}
			</div>

			<div className="flex items-center gap-1">
				<button
					type="button"
					disabled={safePage <= 1}
					onClick={() => onPageChange(safePage - 1)}
					aria-label="Previous page"
					className="inline-flex min-h-10 items-center gap-1 border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
				>
					<ChevronLeft className="size-3.5" aria-hidden="true" />
					<span className="hidden sm:inline">Prev</span>
				</button>

				{visiblePages.map((entry) =>
					entry === "left-ellipsis" || entry === "right-ellipsis" ? (
						<span
							key={entry}
							className="inline-flex size-10 items-center justify-center text-xs text-ink-muted"
						>
							…
						</span>
					) : (
						<button
							key={entry}
							type="button"
							aria-label={`Page ${entry}`}
							aria-current={entry === safePage ? "page" : undefined}
							onClick={() => onPageChange(entry)}
							className={`inline-flex size-10 items-center justify-center border text-xs font-semibold transition-colors cursor-pointer ${
								entry === safePage
									? "border-purple-deep bg-purple-deep text-white"
									: "border-border-subtle bg-canvas text-ink hover:border-ink"
							}`}
						>
							{entry}
						</button>
					),
				)}

				<button
					type="button"
					disabled={safePage >= totalPages}
					onClick={() => onPageChange(safePage + 1)}
					aria-label="Next page"
					className="inline-flex min-h-10 items-center gap-1 border border-border-subtle bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
				>
					<span className="hidden sm:inline">Next</span>
					<ChevronRight className="size-3.5" aria-hidden="true" />
				</button>
			</div>
		</nav>
	);
}
