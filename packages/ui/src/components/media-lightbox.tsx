import {
	ChevronLeft,
	ChevronRight,
	Maximize2,
	Minimize2,
	RotateCcw,
	X,
	ZoomIn,
	ZoomOut,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface LightboxItem {
	id: string;
	title: string;
	caption: string;
	category: string;
	imageUrl?: string;
	accentClass?: string;
}

interface MediaLightboxProps {
	items: readonly LightboxItem[];
	activeIndex: number | null;
	onClose: () => void;
	onSelect: (index: number) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.5;

/**
 * Full-screen interactive gallery lightbox with zoom (buttons, double-click, wheel),
 * drag-to-pan when zoomed, thumbnail filmstrip, fullscreen toggle, and keyboard shortcuts.
 */
export function MediaLightbox({
	items,
	activeIndex,
	onClose,
	onSelect,
}: MediaLightboxProps) {
	const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
	const activeItem = isOpen ? items[activeIndex] : null;
	const prefersReduced = useReducedMotion();

	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const [isDragging, setIsDragging] = useState(false);
	const [isFullscreen, setIsFullscreen] = useState(false);

	const dragStartRef = useRef<{
		x: number;
		y: number;
		panX: number;
		panY: number;
	} | null>(null);
	const containerRef = useRef<HTMLDivElement>(null);

	const resetTransform = useCallback(() => {
		setZoom(1);
		setPan({ x: 0, y: 0 });
	}, []);

	const zoomIn = useCallback(() => {
		setZoom((prev) =>
			Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))),
		);
	}, []);

	const zoomOut = useCallback(() => {
		setZoom((prev) => {
			const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)));
			if (next === 1) setPan({ x: 0, y: 0 });
			return next;
		});
	}, []);

	const goPrev = useCallback(() => {
		if (activeIndex === null || items.length === 0) return;
		resetTransform();
		onSelect((activeIndex - 1 + items.length) % items.length);
	}, [activeIndex, items.length, onSelect, resetTransform]);

	const goNext = useCallback(() => {
		if (activeIndex === null || items.length === 0) return;
		resetTransform();
		onSelect((activeIndex + 1) % items.length);
	}, [activeIndex, items.length, onSelect, resetTransform]);

	// Reset zoom whenever item changes or closes
	useEffect(() => {
		if (!isOpen) {
			resetTransform();
		}
	}, [isOpen, resetTransform]);

	// Lock body scroll while open
	useEffect(() => {
		if (!isOpen) return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [isOpen]);

	// Sync fullscreen state
	useEffect(() => {
		const onFsChange = () => {
			setIsFullscreen(Boolean(document.fullscreenElement));
		};
		document.addEventListener("fullscreenchange", onFsChange);
		return () => document.removeEventListener("fullscreenchange", onFsChange);
	}, []);

	// Keyboard shortcuts: Esc, Arrows, +/-, 0
	useEffect(() => {
		if (!isOpen) return;
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				onClose();
			} else if (event.key === "ArrowRight") {
				goNext();
			} else if (event.key === "ArrowLeft") {
				goPrev();
			} else if (event.key === "+" || event.key === "=") {
				zoomIn();
			} else if (event.key === "-") {
				zoomOut();
			} else if (event.key === "0") {
				resetTransform();
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isOpen, onClose, goNext, goPrev, zoomIn, zoomOut, resetTransform]);

	const toggleFullscreen = async () => {
		if (!containerRef.current) return;
		try {
			if (!document.fullscreenElement) {
				await containerRef.current.requestFullscreen();
			} else {
				await document.exitFullscreen();
			}
		} catch {
			// Fullscreen may be unsupported on some mobile browsers
		}
	};

	const handleWheel = (event: React.WheelEvent) => {
		if (event.deltaY < 0) {
			zoomIn();
		} else {
			zoomOut();
		}
	};

	const handlePointerDown = (event: React.PointerEvent) => {
		if (zoom <= 1) return;
		setIsDragging(true);
		dragStartRef.current = {
			x: event.clientX,
			y: event.clientY,
			panX: pan.x,
			panY: pan.y,
		};
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	};

	const handlePointerMove = (event: React.PointerEvent) => {
		if (!isDragging || !dragStartRef.current) return;
		const dx = event.clientX - dragStartRef.current.x;
		const dy = event.clientY - dragStartRef.current.y;
		setPan({
			x: dragStartRef.current.panX + dx,
			y: dragStartRef.current.panY + dy,
		});
	};

	const handlePointerUp = () => {
		setIsDragging(false);
		dragStartRef.current = null;
	};

	const handleDoubleClick = () => {
		if (zoom > 1) {
			resetTransform();
		} else {
			setZoom(2);
		}
	};

	return (
		<AnimatePresence>
			{isOpen && activeItem && activeIndex !== null && (
				<motion.div
					ref={containerRef}
					role="dialog"
					aria-modal="true"
					aria-label={`${activeItem.title} gallery viewer`}
					initial={prefersReduced ? false : { opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={prefersReduced ? undefined : { opacity: 0 }}
					transition={{ duration: 0.2 }}
					className="fixed inset-0 z-50 flex flex-col bg-[#0e0a12]/96 text-white backdrop-blur-md"
				>
					{/* Top Toolbar: Counter + Zoom / Fullscreen / Close */}
					<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
						<div className="min-w-0">
							<p className="text-mono-meta text-pink-brand">
								{activeIndex + 1} / {items.length} • {activeItem.category}
							</p>
							<p className="truncate text-sm font-semibold text-white">
								{activeItem.title}
							</p>
						</div>

						<div className="flex shrink-0 items-center gap-1.5">
							<button
								type="button"
								onClick={zoomOut}
								disabled={zoom <= MIN_ZOOM}
								aria-label="Zoom out"
								className="inline-flex size-11 items-center justify-center border border-white/20 text-white transition-colors hover:bg-white/10 disabled:opacity-35 cursor-pointer"
							>
								<ZoomOut className="size-4" aria-hidden="true" />
							</button>
							<span className="text-mono-meta hidden min-w-14 text-center text-white/80 sm:inline-block">
								{Math.round(zoom * 100)}%
							</span>
							<button
								type="button"
								onClick={zoomIn}
								disabled={zoom >= MAX_ZOOM}
								aria-label="Zoom in"
								className="inline-flex size-11 items-center justify-center border border-white/20 text-white transition-colors hover:bg-white/10 disabled:opacity-35 cursor-pointer"
							>
								<ZoomIn className="size-4" aria-hidden="true" />
							</button>
							<button
								type="button"
								onClick={resetTransform}
								disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
								aria-label="Reset zoom"
								className="inline-flex size-11 items-center justify-center border border-white/20 text-white transition-colors hover:bg-white/10 disabled:opacity-35 cursor-pointer"
							>
								<RotateCcw className="size-4" aria-hidden="true" />
							</button>
							<button
								type="button"
								onClick={toggleFullscreen}
								aria-label={
									isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
								}
								className="hidden size-11 items-center justify-center border border-white/20 text-white transition-colors hover:bg-white/10 sm:inline-flex cursor-pointer"
							>
								{isFullscreen ? (
									<Minimize2 className="size-4" aria-hidden="true" />
								) : (
									<Maximize2 className="size-4" aria-hidden="true" />
								)}
							</button>
							<button
								type="button"
								onClick={onClose}
								aria-label="Close lightbox"
								className="inline-flex size-11 items-center justify-center border border-pink-brand bg-pink-brand text-ink transition-colors hover:bg-pink-soft cursor-pointer"
							>
								<X className="size-5" aria-hidden="true" />
							</button>
						</div>
					</div>

					{/* Main Interactive Zoom & Pan Stage */}
					<div
						role="application"
						aria-label="Zoomable gallery image canvas"
						onWheel={handleWheel}
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerUp}
						onPointerCancel={handlePointerUp}
						onDoubleClick={handleDoubleClick}
						className={`relative flex flex-1 items-center justify-center overflow-hidden px-4 py-4 select-none ${
							zoom > 1
								? isDragging
									? "cursor-grabbing"
									: "cursor-grab"
								: "cursor-zoom-in"
						}`}
					>
						{items.length > 1 && (
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									goPrev();
								}}
								aria-label="Previous gallery item"
								className="absolute left-3 z-20 inline-flex size-12 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-xs transition-colors hover:border-pink-brand hover:bg-pink-brand hover:text-ink sm:left-6 cursor-pointer"
							>
								<ChevronLeft className="size-5" aria-hidden="true" />
							</button>
						)}

						<AnimatePresence mode="wait">
							<motion.div
								key={activeItem.id}
								initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
								animate={{ opacity: 1, scale: 1 }}
								exit={prefersReduced ? undefined : { opacity: 0, scale: 0.98 }}
								transition={{ duration: 0.22 }}
								className="flex max-h-full max-w-full items-center justify-center"
							>
								{activeItem.imageUrl && (
									<img
										src={activeItem.imageUrl}
										alt={activeItem.title}
										draggable={false}
										style={{
											transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
											transition: isDragging
												? "none"
												: "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
										}}
										className="max-h-[68svh] max-w-[88vw] object-contain shadow-2xl"
									/>
								)}
							</motion.div>
						</AnimatePresence>

						{items.length > 1 && (
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									goNext();
								}}
								aria-label="Next gallery item"
								className="absolute right-3 z-20 inline-flex size-12 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-xs transition-colors hover:border-pink-brand hover:bg-pink-brand hover:text-ink sm:right-6 cursor-pointer"
							>
								<ChevronRight className="size-5" aria-hidden="true" />
							</button>
						)}
					</div>

					{/* Bottom Caption & Thumbnail Filmstrip */}
					<div className="border-t border-white/10 bg-black/60 px-4 py-3.5 pb-safe sm:px-6">
						<p className="mx-auto max-w-2xl text-center text-xs text-white/75 sm:text-sm">
							{activeItem.caption}
							<span className="ml-2 hidden text-white/45 sm:inline">
								(Double-click or scroll to zoom • Drag to pan)
							</span>
						</p>

						{items.length > 1 && (
							<div className="mt-3 flex items-center justify-center gap-2 overflow-x-auto pb-1">
								{items.map((item, idx) => {
									const isCurrent = idx === activeIndex;
									return (
										<button
											key={item.id}
											type="button"
											onClick={() => {
												resetTransform();
												onSelect(idx);
											}}
											aria-label={`View ${item.title}`}
											className={`relative size-12 shrink-0 overflow-hidden border transition-all cursor-pointer sm:size-14 ${
												isCurrent
													? "border-pink-brand ring-2 ring-pink-brand/50"
													: "border-white/20 opacity-55 hover:opacity-100"
											}`}
										>
											{item.imageUrl && (
												<img
													src={item.imageUrl}
													alt=""
													className="h-full w-full object-cover"
												/>
											)}
										</button>
									);
								})}
							</div>
						)}
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
