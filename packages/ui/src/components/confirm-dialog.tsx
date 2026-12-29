import { AlertTriangle, CheckCircle2, Info, Trash2 } from "lucide-react";
import type * as React from "react";
import { Button } from "./button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "./dialog";

export type ConfirmDialogTone =
	"default" | "warning" | "destructive" | "success";

export interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	detail?: React.ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	tone?: ConfirmDialogTone;
	loading?: boolean;
	onConfirm: () => void | Promise<void>;
}

const TONE_META: Record<
	ConfirmDialogTone,
	{
		icon: typeof Info;
		badgeClass: string;
		confirmVariant: "deep" | "default" | "destructive" | "outline";
	}
> = {
	default: {
		icon: Info,
		badgeClass: "bg-blush text-purple-deep border-purple-brand/30",
		confirmVariant: "deep",
	},
	warning: {
		icon: AlertTriangle,
		badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
		confirmVariant: "deep",
	},
	destructive: {
		icon: Trash2,
		badgeClass: "bg-rose-50 text-rose-700 border-rose-300",
		confirmVariant: "deep",
	},
	success: {
		icon: CheckCircle2,
		badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300",
		confirmVariant: "deep",
	},
};

export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	detail,
	confirmLabel = "Confirm",
	cancelLabel = "Cancel",
	tone = "default",
	loading = false,
	onConfirm,
}: ConfirmDialogProps) {
	const meta = TONE_META[tone];
	const Icon = meta.icon;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-md rounded-none border border-ink bg-canvas p-0 shadow-2xl">
				<div className="p-6">
					<DialogHeader className="space-y-3 text-left">
						<div
							className={`inline-flex size-11 items-center justify-center border ${meta.badgeClass}`}
						>
							<Icon className="size-5" aria-hidden="true" />
						</div>
						<DialogTitle className="font-display text-xl font-bold text-ink">
							{title}
						</DialogTitle>
						<DialogDescription className="text-sm leading-relaxed text-ink-secondary">
							{description}
						</DialogDescription>
					</DialogHeader>

					{detail && (
						<div className="mt-4 border border-border-subtle bg-editorial p-3 text-xs text-ink-secondary">
							{detail}
						</div>
					)}
				</div>

				<DialogFooter className="flex flex-col-reverse gap-2 border-t border-border-subtle bg-editorial/60 px-6 py-4 sm:flex-row sm:justify-end">
					<Button
						type="button"
						variant="outline"
						disabled={loading}
						onClick={() => onOpenChange(false)}
					>
						{cancelLabel}
					</Button>
					<Button
						type="button"
						variant={meta.confirmVariant}
						disabled={loading}
						className={
							tone === "destructive"
								? "border-rose-700 bg-rose-700 text-white hover:bg-rose-800"
								: undefined
						}
						onClick={async () => {
							await onConfirm();
							onOpenChange(false);
						}}
					>
						{loading ? "Please wait..." : confirmLabel}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
