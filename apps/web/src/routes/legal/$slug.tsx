import { Breadcrumbs, StateView, WordBoxHeading } from "@nachee/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { usePublicLegalDoc } from "@/lib/public-content";

function LegalPage() {
	const { slug } = Route.useParams();
	const { data } = usePublicLegalDoc(slug);
	const doc = data?.document;
	const formattedTitle =
		doc?.title ||
		slug
			.split("-")
			.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
			.join(" ");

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
							{ label: formattedTitle },
						]}
					/>
					<div className="mt-8 space-y-4">
						<p className="text-mono-meta text-purple-brand">
							Versioned Legal Policy
						</p>
						<WordBoxHeading
							as="h1"
							words={formattedTitle.split(" ")}
							className="text-display-section"
						/>
					</div>
				</div>
			</section>

			<section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
				{doc?.isPublished && doc.bodyMarkdown.trim().length > 0 ? (
					<article className="space-y-4 border border-border-subtle bg-canvas p-8 text-sm leading-relaxed text-ink-secondary whitespace-pre-line">
						<p className="font-mono text-xs uppercase tracking-wider text-purple-brand">
							Version {doc.version}
						</p>
						<div>{doc.bodyMarkdown}</div>
					</article>
				) : (
					<StateView
						variant="pending"
						title="Awaiting Owner-Approved Policy Text"
						description="Legal policies are version-controlled in /admin/faqs and never fabricated."
					/>
				)}
			</section>
		</div>
	);
}

export const Route = createFileRoute("/legal/$slug")({
	component: LegalPage,
});
