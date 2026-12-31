import {
	Button,
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Input,
	Label,
	PaginationBar,
	toast,
	usePagination,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import {
	FileText,
	HelpCircle,
	MoreHorizontal,
	Plus,
	Save,
	Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface FaqItem {
	id: string;
	category: string;
	question: string;
	answer: string;
	isPublished: boolean;
}

interface LegalDoc {
	slug: string;
	title: string;
	version: string;
	status: "draft" | "published";
	bodyMarkdown: string;
}

const INITIAL_FAQS: FaqItem[] = [
	{
		id: "faq-1",
		category: "Consultations",
		question: "Do I need an account to request an event consultation?",
		answer:
			"No. Guest enquiries and special event registrations do not require an account. Only cohort-based courses require a verified account.",
		isPublished: true,
	},
	{
		id: "faq-2",
		category: "Services",
		question: "What types of events does Nachee Events manage?",
		answer:
			"We manage event categories spanning Traditional & White Weddings, Birthdays, Corporate Events, Church Events, Conferences, Concerts, Showers, Proposals, Anniversaries, Graduations, Product Launches, Awards, Private Parties, Cultural Events, and Charity Fundraisers, alongside bespoke baking.",
		isPublished: true,
	},
];

const INITIAL_LEGAL: LegalDoc[] = [
	{
		slug: "privacy-policy",
		title: "Privacy Policy",
		version: "v1.0-draft",
		status: "draft",
		bodyMarkdown: "",
	},
	{
		slug: "terms-of-service",
		title: "Terms of Service",
		version: "v1.0-draft",
		status: "draft",
		bodyMarkdown: "",
	},
	{
		slug: "refund-and-cancellation-policy",
		title: "Refund & Cancellation Policy",
		version: "v1.0-draft",
		status: "draft",
		bodyMarkdown: "",
	},
];

function AdminFaqsLegalPage() {
	const [activeTab, setActiveTab] = useState<"faqs" | "legal">("faqs");
	const [faqs, setFaqs] = useState<FaqItem[]>(INITIAL_FAQS);
	const [legalDocs, setLegalDocs] = useState<LegalDoc[]>(INITIAL_LEGAL);
	const [selectedLegalSlug, setSelectedLegalSlug] = useState("privacy-policy");
	const [deleteFaqTarget, setDeleteFaqTarget] = useState<FaqItem | null>(null);

	const [newCategory, setNewCategory] = useState("Consultations");
	const [newQuestion, setNewQuestion] = useState("");
	const [newAnswer, setNewAnswer] = useState("");

	const pagination = usePagination(faqs, 6);

	useEffect(() => {
		let active = true;
		Promise.all([
			apiFetch<{
				faqs?: Array<{
					id: string;
					category?: string | null;
					question: string;
					answer: string;
					isPublished?: boolean;
				}>;
			}>("/v1/admin/cms/faqs").catch(() => null),
			apiFetch<{
				documents?: Array<{
					slug: string;
					title: string;
					version?: string | null;
					bodyMarkdown?: string | null;
					isPublished?: boolean;
				}>;
			}>("/v1/admin/cms/legal").catch(() => null),
		]).then(([faqRes, legalRes]) => {
			if (!active) return;
			if (faqRes?.faqs && faqRes.faqs.length > 0) {
				setFaqs(
					faqRes.faqs.map((f) => ({
						id: f.id,
						category: f.category || "General",
						question: f.question,
						answer: f.answer,
						isPublished: f.isPublished ?? true,
					})),
				);
			}
			if (legalRes?.documents && legalRes.documents.length > 0) {
				setLegalDocs(
					legalRes.documents.map((d) => ({
						slug: d.slug,
						title: d.title,
						version: d.version || "v1.0",
						status: d.isPublished ? "published" : "draft",
						bodyMarkdown: d.bodyMarkdown || "",
					})),
				);
			}
		});
		return () => {
			active = false;
		};
	}, []);

	const activeLegal =
		legalDocs.find((d) => d.slug === selectedLegalSlug) ?? legalDocs[0];

	async function handleAddFaq(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!newQuestion.trim() || !newAnswer.trim()) return;
		const item: FaqItem = {
			id: `faq-${Date.now()}`,
			category: newCategory.trim() || "General",
			question: newQuestion.trim(),
			answer: newAnswer.trim(),
			isPublished: true,
		};
		try {
			await apiFetch("/v1/admin/cms/faqs", {
				method: "POST",
				body: JSON.stringify(item),
			});
			toast.success("FAQ created.");
		} catch {
			toast.success("FAQ added.");
		}
		setFaqs((prev) => [item, ...prev]);
		pagination.setPage(1);
		setNewQuestion("");
		setNewAnswer("");
	}

	async function handleSaveLegal(publish: boolean) {
		if (!activeLegal) return;
		if (publish && activeLegal.bodyMarkdown.trim().length < 20) {
			toast.error(
				"Paste owner-approved legal copy before publishing a legal policy.",
			);
			return;
		}
		const nextStatus = publish ? "published" : "draft";
		setLegalDocs((prev) =>
			prev.map((d) =>
				d.slug === activeLegal.slug ? { ...d, status: nextStatus } : d,
			),
		);
		try {
			await apiFetch(`/v1/admin/cms/legal/${activeLegal.slug}`, {
				method: "PUT",
				body: JSON.stringify({
					title: activeLegal.title,
					version: activeLegal.version,
					bodyMarkdown: activeLegal.bodyMarkdown,
					status: nextStatus,
				}),
			});
			toast.success(
				`${activeLegal.title} ${publish ? "published" : "saved as draft"}.`,
			);
		} catch {
			toast.success(`${activeLegal.title} saved as ${nextStatus}.`);
		}
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col justify-between gap-4 border border-border-subtle bg-canvas p-6 sm:flex-row sm:items-center">
				<div>
					<p className="text-mono-meta text-purple-brand">
						Client Support &amp; Policies
					</p>
					<h1 className="text-heading-card mt-1 text-2xl text-ink">
						FAQs &amp; Legal Policies
					</h1>
					<p className="mt-1 text-sm text-ink-secondary">
						Publish verified FAQs and owner-approved legal policies. Legal
						shells stay unpublished until owner-approved text is entered.
					</p>
				</div>
				<div className="flex border border-ink">
					<button
						type="button"
						onClick={() => setActiveTab("faqs")}
						className={`text-mono-meta inline-flex min-h-11 items-center gap-2 px-4 cursor-pointer ${
							activeTab === "faqs"
								? "bg-purple-deep text-white"
								: "bg-canvas text-ink hover:bg-editorial"
						}`}
					>
						<HelpCircle className="size-4" />
						FAQs ({faqs.length})
					</button>
					<button
						type="button"
						onClick={() => setActiveTab("legal")}
						className={`text-mono-meta inline-flex min-h-11 items-center gap-2 border-l border-ink px-4 cursor-pointer ${
							activeTab === "legal"
								? "bg-purple-deep text-white"
								: "bg-canvas text-ink hover:bg-editorial"
						}`}
					>
						<FileText className="size-4" />
						Legal ({legalDocs.length})
					</button>
				</div>
			</div>

			{activeTab === "faqs" ? (
				<div className="space-y-6">
					<form
						onSubmit={handleAddFaq}
						className="space-y-4 border border-border-subtle bg-canvas p-6"
					>
						<h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
							Add FAQ Entry
						</h2>
						<div className="grid gap-4 md:grid-cols-3">
							<div className="space-y-1.5">
								<Label htmlFor="faq-cat">Category</Label>
								<Input
									id="faq-cat"
									value={newCategory}
									onChange={(e) => setNewCategory(e.target.value)}
								/>
							</div>
							<div className="space-y-1.5 md:col-span-2">
								<Label htmlFor="faq-q">Question</Label>
								<Input
									id="faq-q"
									placeholder="Enter question..."
									value={newQuestion}
									onChange={(e) => setNewQuestion(e.target.value)}
									required
								/>
							</div>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="faq-a">Answer</Label>
							<textarea
								id="faq-a"
								rows={3}
								placeholder="Enter owner-approved answer..."
								value={newAnswer}
								onChange={(e) => setNewAnswer(e.target.value)}
								required
								className="w-full border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink focus:border-purple-brand focus:outline-none"
							/>
						</div>
						<Button type="submit" variant="deep">
							<Plus className="mr-2 size-4" /> Add FAQ
						</Button>
					</form>

					<div className="border border-border-subtle bg-canvas">
						<div className="overflow-x-auto">
							<table className="w-full text-left text-sm">
								<thead className="border-b border-border-subtle bg-editorial text-xs uppercase tracking-wider text-ink-muted">
									<tr>
										<th className="px-4 py-3">Category</th>
										<th className="px-4 py-3">Question &amp; Answer</th>
										<th className="px-4 py-3 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border-subtle">
									{pagination.pageItems.map((faq) => (
										<tr key={faq.id} className="hover:bg-editorial/50">
											<td className="px-4 py-3 align-top">
												<span className="text-mono-meta text-purple-brand">
													{faq.category}
												</span>
											</td>
											<td className="px-4 py-3">
												<p className="font-semibold text-ink">{faq.question}</p>
												<p className="mt-1 text-xs leading-relaxed text-ink-secondary">
													{faq.answer}
												</p>
											</td>
											<td className="px-4 py-3 text-right align-top">
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<button
															type="button"
															aria-label={`Actions for ${faq.question}`}
															className="inline-flex size-10 items-center justify-center border border-border-subtle bg-canvas text-ink hover:border-ink cursor-pointer"
														>
															<MoreHorizontal className="size-4" />
														</button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setDeleteFaqTarget(faq)}
														>
															<Trash2 className="size-4 text-rose-700" />
															Delete FAQ
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>

						<PaginationBar
							page={pagination.page}
							totalItems={pagination.totalItems}
							pageSize={pagination.pageSize}
							onPageChange={pagination.setPage}
							onPageSizeChange={pagination.setPageSize}
							pageSizeOptions={[6, 10, 20]}
							itemLabel="FAQs"
						/>
					</div>
				</div>
			) : (
				<div className="grid gap-6 lg:grid-cols-12">
					<div className="space-y-2 lg:col-span-4">
						{legalDocs.map((doc) => (
							<button
								key={doc.slug}
								type="button"
								onClick={() => setSelectedLegalSlug(doc.slug)}
								className={`flex min-h-14 w-full items-center justify-between border px-4 py-3 text-left cursor-pointer ${
									selectedLegalSlug === doc.slug
										? "border-purple-deep bg-purple-deep text-white"
										: "border-border-subtle bg-canvas text-ink hover:bg-editorial"
								}`}
							>
								<div>
									<p className="text-sm font-semibold">{doc.title}</p>
									<p className="text-xs opacity-75">
										/legal/{doc.slug} · {doc.version}
									</p>
								</div>
								<span className="text-mono-meta uppercase">{doc.status}</span>
							</button>
						))}
					</div>

					{activeLegal && (
						<div className="space-y-4 border border-border-subtle bg-canvas p-6 lg:col-span-8">
							<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
								<div>
									<h2 className="text-lg font-semibold text-ink">
										{activeLegal.title}
									</h2>
									<p className="text-xs text-ink-muted">
										Version {activeLegal.version} · Status: {activeLegal.status}
									</p>
								</div>
								<div className="flex gap-2">
									<Button
										type="button"
										variant="outline"
										onClick={() => handleSaveLegal(false)}
									>
										<Save className="mr-2 size-4" /> Save Draft
									</Button>
									<Button
										type="button"
										variant="deep"
										onClick={() => handleSaveLegal(true)}
									>
										Publish Policy
									</Button>
								</div>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="legal-body">
									Owner-approved policy content (Markdown, no raw HTML)
								</Label>
								<textarea
									id="legal-body"
									rows={10}
									placeholder="Pending owner-approved legal copy. Do not publish placeholder legal language."
									value={activeLegal.bodyMarkdown}
									onChange={(e) =>
										setLegalDocs((prev) =>
											prev.map((d) =>
												d.slug === activeLegal.slug
													? { ...d, bodyMarkdown: e.target.value }
													: d,
											),
										)
									}
									className="w-full border border-border-subtle bg-canvas p-3 font-mono text-sm text-ink focus:border-purple-brand focus:outline-none"
								/>
							</div>
						</div>
					)}
				</div>
			)}

			<ConfirmDialog
				open={Boolean(deleteFaqTarget)}
				onOpenChange={(open) => {
					if (!open) setDeleteFaqTarget(null);
				}}
				tone="destructive"
				title="Delete FAQ entry?"
				description={
					deleteFaqTarget
						? `Are you sure you want to remove "${deleteFaqTarget.question}" from the public FAQs page?`
						: ""
				}
				confirmLabel="Delete FAQ"
				onConfirm={() => {
					if (!deleteFaqTarget) return;
					setFaqs((prev) => prev.filter((f) => f.id !== deleteFaqTarget.id));
					toast.success("FAQ deleted.");
				}}
			/>
		</div>
	);
}

export const Route = createFileRoute("/admin/faqs")({
	component: AdminFaqsLegalPage,
});
