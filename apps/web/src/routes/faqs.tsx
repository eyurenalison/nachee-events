import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
	Breadcrumbs,
	Input,
	SplitCtaContent,
	WordBoxHeading,
} from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { usePublicFaqs } from "@/lib/public-content";

const SAMPLE_FAQS = [
	{
		category: "Consultations",
		q: "Do I need an account to book a consultation?",
		a: "No account is needed. Submit your event details on the Consult page or reach out directly via WhatsApp.",
	},
	{
		category: "Events",
		q: "How do free and paid special event registrations work?",
		a: "Free events confirm immediately without any payment gateway. Paid events reserve your seat and confirm once payment is verified.",
	},
	{
		category: "Courses",
		q: "Are course videos downloadable?",
		a: "Course lessons stream privately on the learning platform and are not offered for download. Eligible graduates can download their verified PDF certificate.",
	},
] as const;

function FaqsPage() {
	const [search, setSearch] = useState("");
	const { data: liveData } = usePublicFaqs();

	const allFaqs = useMemo(() => {
		const live = liveData?.faqs ?? [];
		if (live.length > 0) {
			return live.map((f) => ({
				category: f.category || "General",
				q: f.question,
				a: f.answer,
			}));
		}
		return SAMPLE_FAQS;
	}, [liveData?.faqs]);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		if (!q) return allFaqs;
		return allFaqs.filter(
			(item) =>
				item.q.toLowerCase().includes(q) ||
				item.a.toLowerCase().includes(q) ||
				item.category.toLowerCase().includes(q),
		);
	}, [search, allFaqs]);

	return (
		<div className="bg-canvas text-ink">
			<section className="border-b border-border-subtle bg-editorial px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
				<div className="mx-auto max-w-4xl">
					<Breadcrumbs
						items={[
							{
								label: "Home",
								renderLink: (label) => (
									<Link
										to="/"
										className="hover:text-purple-brand hover:underline"
									>
										{label}
									</Link>
								),
							},
							{ label: "FAQs" },
						]}
					/>
					<div className="mt-8 space-y-4">
						<p className="text-mono-meta text-purple-brand">
							CMS-Managed Knowledge Base
						</p>
						<WordBoxHeading
							as="h1"
							words={["Frequently", "Asked", "Questions"]}
							className="text-display-section"
						/>
					</div>

					<div className="relative mt-8 max-w-xl">
						<Search
							className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
							aria-hidden="true"
						/>
						<Input
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Search questions..."
							aria-label="Search FAQs"
							className="rounded-none border-ink bg-canvas pl-10"
						/>
					</div>
				</div>
			</section>

			<section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
				<Accordion type="single" collapsible>
					{filtered.map((item, idx) => (
						<AccordionItem key={item.q} value={`faq-${idx}`}>
							<AccordionTrigger>{item.q}</AccordionTrigger>
							<AccordionContent>{item.a}</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>

				<div className="mt-14 flex flex-col items-start justify-between gap-6 bg-pink-soft p-8 sm:flex-row sm:items-center sm:p-10">
					<div className="space-y-1">
						<p className="text-mono-meta text-purple-deep">Direct Support</p>
						<p className="text-heading-card text-ink">
							Still have a question for Nachee Events?
						</p>
					</div>
					<Link to="/consult" className="group shrink-0">
						<SplitCtaContent label="Contact Nachee" tone="dark" />
					</Link>
				</div>
			</section>
		</div>
	);
}

export const Route = createFileRoute("/faqs")({
	component: FaqsPage,
});
