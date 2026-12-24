import {
	motion,
	useReducedMotion,
	useScroll,
	useSpring,
	useTransform,
} from "motion/react";
import type * as React from "react";
import { useRef } from "react";
import { cn } from "../lib/utils";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Spring-smoothed 2px reading progress bar pinned to the top edge of the viewport.
 */
export function ScrollProgressBar({ className }: { className?: string }) {
	const prefersReduced = useReducedMotion();
	const { scrollYProgress } = useScroll();
	const scaleX = useSpring(scrollYProgress, {
		stiffness: 160,
		damping: 26,
		restDelta: 0.001,
	});

	if (prefersReduced) return null;

	return (
		<motion.div
			aria-hidden="true"
			style={{ scaleX }}
			className={cn(
				"pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-pink-vivid",
				className,
			)}
		/>
	);
}

/**
 * Architectural 1px hairline that draws itself smoothly from left to right on scroll.
 */
export function AnimatedRule({ className }: { className?: string }) {
	const prefersReduced = useReducedMotion();

	if (prefersReduced) {
		return (
			<div
				aria-hidden="true"
				className={cn("h-px w-full bg-border-subtle", className)}
			/>
		);
	}

	return (
		<motion.div
			aria-hidden="true"
			initial={{ scaleX: 0 }}
			whileInView={{ scaleX: 1 }}
			viewport={{ once: true, amount: 0.3 }}
			transition={{ duration: 0.85, ease: EDITORIAL_EASE }}
			className={cn("h-px w-full origin-left bg-border-subtle", className)}
		/>
	);
}

interface RevealProps {
	children: React.ReactNode;
	className?: string;
	delay?: number;
	y?: number;
	direction?: "up" | "down" | "left" | "right" | "none";
}

/**
 * Scroll-triggered entrance animation using transform & opacity only.
 */
export function Reveal({
	children,
	className,
	delay = 0,
	y = 32,
	direction = "up",
}: RevealProps) {
	const prefersReduced = useReducedMotion();

	if (prefersReduced) {
		return <div className={className}>{children}</div>;
	}

	const initialOffset =
		direction === "up"
			? { x: 0, y }
			: direction === "down"
				? { x: 0, y: -y }
				: direction === "left"
					? { x: y, y: 0 }
					: direction === "right"
						? { x: -y, y: 0 }
						: { x: 0, y: 0 };

	return (
		<motion.div
			className={className}
			initial={{ opacity: 0, ...initialOffset }}
			whileInView={{ opacity: 1, x: 0, y: 0 }}
			viewport={{ once: true, amount: 0.12 }}
			transition={{
				duration: 0.72,
				delay,
				ease: EDITORIAL_EASE,
			}}
		>
			{children}
		</motion.div>
	);
}

/**
 * Luxury editorial curtain reveal for photography:
 * Smooth clip-path unmask + gentle scale settle (1.12 -> 1.0) on scroll.
 */
export function ImageReveal({
	src,
	alt,
	className,
	imgClassName,
	delay = 0,
}: {
	src: string;
	alt: string;
	className?: string;
	imgClassName?: string;
	delay?: number;
}) {
	const prefersReduced = useReducedMotion();

	if (prefersReduced) {
		return (
			<div className={cn("overflow-hidden", className)}>
				<img
					src={src}
					alt={alt}
					loading="lazy"
					className={cn("h-full w-full object-cover", imgClassName)}
				/>
			</div>
		);
	}

	return (
		<motion.div
			initial={{ clipPath: "inset(14% 0% 0% 0%)", opacity: 0.35 }}
			whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
			viewport={{ once: true, amount: 0.15 }}
			transition={{ duration: 0.85, delay, ease: EDITORIAL_EASE }}
			className={cn("overflow-hidden", className)}
		>
			<motion.img
				src={src}
				alt={alt}
				loading="lazy"
				initial={{ scale: 1.12 }}
				whileInView={{ scale: 1 }}
				viewport={{ once: true, amount: 0.15 }}
				transition={{ duration: 1.05, delay, ease: EDITORIAL_EASE }}
				className={cn("h-full w-full object-cover", imgClassName)}
			/>
		</motion.div>
	);
}

interface StaggerProps {
	children: React.ReactNode;
	className?: string;
	stagger?: number;
}

export function StaggerGroup({
	children,
	className,
	stagger = 0.08,
}: StaggerProps) {
	const prefersReduced = useReducedMotion();

	if (prefersReduced) {
		return <div className={className}>{children}</div>;
	}

	return (
		<motion.div
			className={className}
			initial="hidden"
			whileInView="visible"
			viewport={{ once: true, amount: 0.08 }}
			variants={{
				hidden: {},
				visible: {
					transition: {
						staggerChildren: stagger,
					},
				},
			}}
		>
			{children}
		</motion.div>
	);
}

export function StaggerItem({ children, className }: StaggerProps) {
	const prefersReduced = useReducedMotion();

	if (prefersReduced) {
		return <div className={cn(className)}>{children}</div>;
	}

	return (
		<motion.div
			className={cn(className)}
			variants={{
				hidden: { opacity: 0, y: 28, scale: 0.97 },
				visible: {
					opacity: 1,
					y: 0,
					scale: 1,
					transition: { duration: 0.62, ease: EDITORIAL_EASE },
				},
			}}
		>
			{children}
		</motion.div>
	);
}

interface ParallaxImageProps {
	src: string;
	alt: string;
	className?: string;
	imgClassName?: string;
	offset?: number;
}

/**
 * Scroll-linked vertical parallax image frame (GPU transform only).
 */
export function ParallaxImage({
	src,
	alt,
	className,
	imgClassName,
	offset = 48,
}: ParallaxImageProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const prefersReduced = useReducedMotion();

	const { scrollYProgress } = useScroll({
		target: containerRef,
		offset: ["start end", "end start"],
	});

	const rawY = useTransform(scrollYProgress, [0, 1], [-offset, offset]);
	const y = useSpring(rawY, { stiffness: 120, damping: 24 });

	return (
		<div ref={containerRef} className={cn("overflow-hidden", className)}>
			<motion.img
				src={src}
				alt={alt}
				loading="lazy"
				style={prefersReduced ? undefined : { y, scale: 1.15 }}
				className={cn("h-full w-full object-cover", imgClassName)}
			/>
		</div>
	);
}

/**
 * Scroll-driven horizontal editorial ticker that glides live in response to scroll position.
 */
export function ScrollTickerBand({
	items,
	className,
}: {
	items: readonly string[];
	className?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const prefersReduced = useReducedMotion();

	const { scrollYProgress } = useScroll({
		target: ref,
		offset: ["start end", "end start"],
	});
	const rawX = useTransform(scrollYProgress, [0, 1], [40, -220]);
	const x = useSpring(rawX, { stiffness: 120, damping: 26 });

	return (
		<div
			ref={ref}
			className={cn(
				"overflow-hidden border-y border-border-subtle bg-stage py-4 text-white",
				className,
			)}
		>
			<motion.div
				style={prefersReduced ? undefined : { x }}
				className="text-mono-meta flex w-max items-center gap-8 px-6"
			>
				{(["a", "b"] as const).flatMap((copy) =>
					items.map((item) => (
						<span
							key={`${copy}-${item}`}
							className="inline-flex items-center gap-8 whitespace-nowrap"
						>
							<span>{item}</span>
							<span aria-hidden="true" className="text-pink-brand">
								•
							</span>
						</span>
					)),
				)}
			</motion.div>
		</div>
	);
}
