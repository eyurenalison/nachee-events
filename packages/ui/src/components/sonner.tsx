import { Toaster as SonnerToaster, toast } from "sonner";

export function Toaster() {
	return (
		<SonnerToaster
			position="bottom-right"
			richColors
			closeButton
			toastOptions={{
				style: {
					fontFamily: "var(--font-sans)",
					borderRadius: "var(--radius-control)",
				},
			}}
		/>
	);
}

export { toast };
