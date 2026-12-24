import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import { cn } from "../lib/utils";

export interface SplitCtaProps {
	label: string;
	tone?: "dark" | "light" | "purple";
	className?: string;
}

/**
 * Architectural split CTA (The Drake pattern) with dual-arrow slide micro-interaction:
 * Sharp 1px-bordered uppercase mono box paired with a detached circular arrow button.
 */
export function SplitCtaContent({
	label,
	tone = "dark",
	className,
}: SplitCtaProps) {
	const boxTone =
		tone === "light"
			? "border-white/75 text-white group-hover:bg-white group-hover:text-ink"
			: tone === "purple"
				? "border-purple-deep bg-purple-deep text-white group-hover:bg-ink group-hover:border-ink"
				: "border-ink text-ink group-hover:bg-ink group-hover:text-white";

	const circleTone =
		tone === "light"
			? "border-white/75 text-white group-hover:bg-pink-brand group-hover:border-pink-brand group-hover:text-ink"
			: tone === "purple"
				? "border-purple-deep text-purple-deep group-hover:bg-purple-deep group-hover:text-white"
				: "border-ink text-ink group-hover:bg-purple-deep group-hover:border-purple-deep group-hover:text-white";

	return (
		<span className={cn("inline-flex items-center gap-2", className)}>
			<span
				className={cn(
					"text-mono-meta inline-flex min-h-11 items-center border px-4 py-2 transition-colors duration-300",
					boxTone,
				)}
			>
				{label}
			</span>
			<span
				aria-hidden="true"
				className={cn(
					"relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border transition-all duration-300 group-hover:scale-105",
					circleTone,
				)}
			>
				<ArrowRight className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-8" />
				<ArrowRight className="absolute size-4 -translate-x-8 transition-transform duration-300 ease-out group-hover:translate-x-0" />
			</span>
		</span>
	);
}

export function WordBoxHeading({
	words,
	as: Tag = "h2",
	className,
	tileClassName,
}: {
	words: readonly string[];
	as?: "h1" | "h2" | "h3";
	className?: string;
	tileClassName?: string;
}) {
	const prefersReduced = useReducedMotion();

	if (prefersReduced) {
		return (
			<Tag
				className={cn(
					"flex flex-wrap items-center gap-x-1.5 gap-y-1.5",
					className,
				)}
			>
				{words.map((word) => (
					<span key={word} className={cn("drake-word-tile", tileClassName)}>
						{word}
					</span>
				))}
			</Tag>
		);
	}

	return (
		<Tag
			className={cn(
				"flex flex-wrap items-center gap-x-1.5 gap-y-1.5",
				className,
			)}
		>
			{words.map((word, idx) => (
				<motion.span
					key={word}
					initial={{ opacity: 0, y: 24, rotateX: -20, scale: 0.94 }}
					whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
					viewport={{ once: true, amount: 0.2 }}
					transition={{
						duration: 0.55,
						delay: idx * 0.08,
						ease: [0.22, 1, 0.36, 1],
					}}
					className={cn("drake-word-tile", tileClassName)}
				>
					{word}
				</motion.span>
			))}
		</Tag>
	);
}

export type { React };
