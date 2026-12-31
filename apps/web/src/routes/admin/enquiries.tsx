import {
	Button,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Loader2, MoreHorizontal, RefreshCw } from "lucide-react";
import { useState } from "react";
import { apiFetch, buildFallbackWhatsAppUrl } from "@/lib/api";

type EnquiryStatus = "new" | "contacted" | "quoted" | "archived";

interface EnquiryRow {
	id: string;
	fullName: string;
	email: string;
	phone: string;
	categorySlug: string;
	eventDateText: string;
	message: string;
	status: EnquiryStatus;
	createdAt: string;
}

const SAMPLE_ENQUIRIES: EnquiryRow[] = [
	{
		id: "enq-demo-1",
		fullName: "Guest Enquiry Preview",
		email: "guest@example.com",
		phone: "+2340000000000",
		categorySlug: "weddings-traditional-and-white",
		eventDateText: "November 2026",
		message:
			"Interested in full wedding planning and bespoke 3-tier celebration cake.",
		status: "new",
		createdAt: "Today",
	},
];

function AdminEnquiriesPage() {
	const queryClient = useQueryClient();
	const [statusFilter, setStatusFilter] = useState<string>("all");

	const enquiriesQuery = useQuery({
		queryKey: ["admin", "enquiries", "list"],
		queryFn: () =>
			apiFetch<{
				enquiries?: Array<{
					id: string;
					fullName: string;
					email: string;
					phone?: string | null;
					categorySlug: string;
					eventDateText?: string | null;
					message: string;
					status: string;
					createdAt: string;
				}>;
			}>("/v1/admin/enquiries"),
		staleTime: 60_000,
		refetchOnWindowFocus: false,
	});

	const liveEnquiries: EnquiryRow[] = (
		enquiriesQuery.data?.enquiries ?? []
	).map((row) => ({
		id: row.id,
		fullName: row.fullName,
		email: row.email,
		phone: row.phone ?? "",
		categorySlug: row.categorySlug,
		eventDateText: row.eventDateText ?? "Flexible",
		message: row.message,
		status:
			row.status === "contacted" ||
			row.status === "quoted" ||
			row.status === "archived"
				? row.status
				: "new",
		createdAt: row.createdAt
			? new Date(row.createdAt).toLocaleDateString("en-US", {
					month: "short",
					day: "numeric",
					hour: "2-digit",
					minute: "2-digit",
				})
			: "Today",
	}));

	const enquiries =
		enquiriesQuery.isError && liveEnquiries.length === 0
			? SAMPLE_ENQUIRIES
			: liveEnquiries;

	const filtered =
		statusFilter === "all"
			? enquiries
			: enquiries.filter((e) => e.status === statusFilter);

	const pagination = usePagination(filtered, 10);

	async function updateStatus(id: string, status: EnquiryStatus) {
		try {
			await apiFetch(`/v1/admin/enquiries/${id}`, {
				method: "PATCH",
				body: JSON.stringify({ status }),
			});
			await queryClient.invalidateQueries({
				queryKey: ["admin", "enquiries", "list"],
			});
			toast.success(`Enquiry marked ${status}.`);
		} catch (err) {
			toast.error(
				err instanceof Error ? err.message : "Failed to update enquiry status.",
			);
		}
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Client Consultations
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						Enquiries &amp; Follow-up
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Guest consultation requests submitted from the website. Update
						status or open an explicit WhatsApp follow-up from each row menu.
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-1.5">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => {
							void enquiriesQuery.refetch();
							toast.success("Enquiries refreshed.");
						}}
					>
						<RefreshCw
							className={`mr-1.5 size-3.5 ${enquiriesQuery.isFetching ? "animate-spin" : ""}`}
						/>
						Refresh
					</Button>
					{(["all", "new", "contacted", "quoted", "archived"] as const).map(
						(st) => (
							<button
								key={st}
								type="button"
								onClick={() => {
									setStatusFilter(st);
									pagination.setPage(1);
								}}
								className={`text-mono-meta min-h-10 border px-3 uppercase cursor-pointer ${
									statusFilter === st
										? "border-purple-deep bg-purple-deep text-white"
										: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
								}`}
							>
								{st}
							</button>
						),
					)}
				</div>
			</div>

			<div className="border border-border-subtle bg-canvas">
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm">
						<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
							<tr>
								<th className="px-4 py-3">Client</th>
								<th className="hidden px-4 py-3 md:table-cell">Category</th>
								<th className="hidden px-4 py-3 lg:table-cell">Summary</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3 text-right">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border-subtle">
							{enquiriesQuery.isLoading ? (
								<tr>
									<td
										colSpan={5}
										className="px-4 py-10 text-center text-sm text-ink-muted"
									>
										<span className="inline-flex items-center gap-2">
											<Loader2 className="size-4 animate-spin text-purple-brand" />
											Loading enquiries…
										</span>
									</td>
								</tr>
							) : pagination.pageItems.length === 0 ? (
								<tr>
									<td
										colSpan={5}
										className="px-4 py-8 text-center text-sm text-ink-muted"
									>
										No enquiries in this status. Guest submissions from{" "}
										<span className="font-mono">/consult</span> appear here
										automatically.
									</td>
								</tr>
							) : (
								pagination.pageItems.map((row) => {
									const waUrl = buildFallbackWhatsAppUrl({
										contactPhone: row.phone,
										fullName: row.fullName,
										categoryName: row.categorySlug,
										eventDateText: row.eventDateText,
									});
									return (
										<tr key={row.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3">
												<p className="font-semibold text-ink">{row.fullName}</p>
												<p className="text-xs text-ink-muted">
													{row.email} · {row.phone}
												</p>
											</td>
											<td className="hidden px-4 py-3 md:table-cell">
												<p className="text-xs font-medium text-ink">
													{row.categorySlug}
												</p>
												<p className="text-xs text-ink-muted">
													Target: {row.eventDateText}
												</p>
											</td>
											<td className="hidden max-w-xs px-4 py-3 lg:table-cell">
												<p className="line-clamp-2 text-xs text-ink-secondary">
													{row.message}
												</p>
											</td>
											<td className="px-4 py-3">
												<span className="text-mono-meta bg-blush px-2.5 py-0.5 text-purple-deep uppercase">
													{row.status}
												</span>
											</td>
											<td className="px-4 py-3 text-right">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${row.fullName}`}
															className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem asChild>
															<a
																href={waUrl}
																target="_blank"
																rel="noopener noreferrer"
															>
																<ExternalLink className="size-4 text-purple-brand" />
																WhatsApp Follow-up
															</a>
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														{(
															[
																"new",
																"contacted",
																"quoted",
																"archived",
															] as const
														).map((st) => (
															<DropdownMenuItem
																key={st}
																disabled={row.status === st}
																onSelect={() => void updateStatus(row.id, st)}
															>
																Mark as {st}
															</DropdownMenuItem>
														))}
													</DropdownMenuContent>
												</DropdownMenu>
											</td>
										</tr>
									);
								})
							)}
						</tbody>
					</table>
				</div>

				<PaginationBar
					page={pagination.page}
					totalItems={pagination.totalItems}
					pageSize={pagination.pageSize}
					onPageChange={pagination.setPage}
					onPageSizeChange={pagination.setPageSize}
					pageSizeOptions={[5, 10, 20]}
					itemLabel="enquiries"
				/>
			</div>
		</div>
	);
}

export const Route = createFileRoute("/admin/enquiries")({
	component: AdminEnquiriesPage,
});
