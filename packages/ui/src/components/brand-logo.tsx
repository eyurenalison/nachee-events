import { cn } from "../lib/utils";

export interface BrandLogoProps {
	variant?:
		| "light"
		| "dark"
		| "mark-light"
		| "mark-dark"
		| "lockup-light"
		| "lockup-dark";
	className?: string;
	alt?: string;
}

const LOGO_SRC: Record<NonNullable<BrandLogoProps["variant"]>, string> = {
	light: "/brand/logo-light.png",
	dark: "/brand/logo-dark.png",
	"mark-light": "/brand/logo-mark-light.png",
	"mark-dark": "/brand/logo-mark-dark.png",
	"lockup-light": "/brand/logo-horizontal-light.png",
	"lockup-dark": "/brand/logo-horizontal-dark.png",
};

/**
 * Official Nachee Events brand logo (100% original artwork, zero HTML text write-up).
 * - lockup-light / lockup-dark: Restructured high-resolution horizontal logo PNG for navbars
 * - light / dark: Full vertical botanical crest PNG for footers, drawers, and auth panels
 * - mark-light / mark-dark: Circular "N" monogram PNG for compact scrolled headers
 */
export function BrandLogo({
	variant = "dark",
	className,
	alt = "Nachee Events",
}: BrandLogoProps) {
	const defaultSize =
		variant === "lockup-light" || variant === "lockup-dark"
			? "h-10 sm:h-11"
			: variant === "mark-light" || variant === "mark-dark"
				? "h-9"
				: "h-24 sm:h-28";

	return (
		<img
			src={LOGO_SRC[variant]}
			alt={alt}
			className={cn(
				"w-auto object-contain select-none",
				defaultSize,
				className,
			)}
		/>
	);
}
