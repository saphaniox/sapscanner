import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Minus, Plus, X } from "lucide-react";

type ViewerPage = {
  id?: string;
  image: string;
};

export function FullscreenDocumentViewer({
  open,
  title,
  pages,
  page,
  onPageChange,
  onClose,
  actions,
  immersive = false,
  defaultControlsVisible = true,
}: {
  open: boolean;
  title: string;
  pages: ViewerPage[];
  page: number;
  onPageChange: (page: number) => void;
  onClose: () => void;
  actions?: ReactNode;
  immersive?: boolean;
  defaultControlsVisible?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [browserFullscreen, setBrowserFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(defaultControlsVisible);
  const current = pages[page];

  const previous = useCallback(() => {
    onPageChange(Math.max(0, page - 1));
  }, [onPageChange, page]);

  const next = useCallback(() => {
    onPageChange(Math.min(pages.length - 1, page + 1));
  }, [onPageChange, page, pages.length]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
      if (event.key === "+" || event.key === "=") {
        setZoom((value) => Math.min(3, value + 0.25));
      }
      if (event.key === "-") setZoom((value) => Math.max(0.5, value - 0.25));
      if (event.key === "Enter" || event.key === " ") {
        setControlsVisible((visible) => (immersive ? !visible : true));
      }
    };
    const handleFullscreen = () => setBrowserFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("keydown", handleKey);
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, [immersive, next, onClose, open, previous]);

  useEffect(() => {
    if (open) {
      setZoom(1);
      setControlsVisible(defaultControlsVisible);
    }
  }, [defaultControlsVisible, open, page]);

  useEffect(() => {
    if (!open || !immersive || !controlsVisible) return undefined;
    const timer = window.setTimeout(() => setControlsVisible(false), 4200);
    return () => window.clearTimeout(timer);
  }, [controlsVisible, immersive, open, page]);

  if (!open || !current) return null;

  function showControls() {
    setControlsVisible(true);
  }

  function toggleControls() {
    setControlsVisible((visible) => (immersive ? !visible : true));
  }

  async function toggleBrowserFullscreen() {
    if (typeof document === "undefined") return;
    showControls();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await frameRef.current?.requestFullscreen?.();
    } catch {
      setBrowserFullscreen(false);
    }
  }

  const controlState = controlsVisible
    ? "translate-y-0 opacity-100"
    : "pointer-events-none opacity-0";

  return (
    <div
      ref={frameRef}
      className="fixed inset-0 z-[70] bg-zinc-950 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen document preview"
    >
      <div className="absolute inset-0 overflow-hidden" onClick={toggleControls}>
        <div className="flex size-full overflow-auto px-3 py-3">
          <div className="flex min-h-full w-full items-center justify-center">
            <img
              src={current.image}
              alt={`${title} page ${page + 1}`}
              className="block rounded-sm bg-white shadow-2xl shadow-black/50"
              style={{
                maxHeight: zoom === 1 ? "calc(100vh - 1.5rem)" : undefined,
                maxWidth: zoom === 1 ? "calc(100vw - 1.5rem)" : "none",
                width: zoom === 1 ? "auto" : `${Math.round(zoom * 100)}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div
        className={`absolute inset-x-0 top-0 z-20 border-b border-white/10 bg-zinc-950/85 px-3 py-3 shadow-xl backdrop-blur transition duration-200 ${controlState}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button
            onClick={onClose}
            className="grid size-10 place-items-center rounded-md hover:bg-white/10"
            aria-label="Close full-screen preview"
          >
            <X className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{title}</p>
            <p className="text-xs text-white/60">
              Page {page + 1} of {pages.length}
            </p>
          </div>
          <div className="hidden items-center gap-1 rounded-md bg-white/5 p-1 sm:flex">
            <button
              onClick={previous}
              disabled={page === 0}
              className="grid size-9 place-items-center rounded disabled:opacity-40 enabled:hover:bg-white/10"
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={next}
              disabled={page >= pages.length - 1}
              className="grid size-9 place-items-center rounded disabled:opacity-40 enabled:hover:bg-white/10"
              aria-label="Next page"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="flex items-center gap-1 rounded-md bg-white/5 p-1">
            <button
              onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
              className="grid size-9 place-items-center rounded hover:bg-white/10"
              aria-label="Zoom out"
            >
              <Minus className="size-4" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="h-9 min-w-14 rounded px-2 text-xs font-semibold hover:bg-white/10"
              aria-label="Reset zoom"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
              className="grid size-9 place-items-center rounded hover:bg-white/10"
              aria-label="Zoom in"
            >
              <Plus className="size-4" />
            </button>
          </div>
          <button
            onClick={() => void toggleBrowserFullscreen()}
            className="grid size-10 place-items-center rounded-md hover:bg-white/10"
            aria-label={
              browserFullscreen ? "Exit browser full screen" : "Enter browser full screen"
            }
          >
            {browserFullscreen ? (
              <Minimize2 className="size-5" />
            ) : (
              <Maximize2 className="size-5" />
            )}
          </button>
        </div>
      </div>

      <button
        onClick={(event) => {
          event.stopPropagation();
          showControls();
          previous();
        }}
        disabled={page === 0}
        className={`absolute left-3 top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white shadow-lg backdrop-blur transition disabled:hidden md:grid ${controlState}`}
        aria-label="Previous page"
      >
        <ChevronLeft className="size-6" />
      </button>
      <button
        onClick={(event) => {
          event.stopPropagation();
          showControls();
          next();
        }}
        disabled={page >= pages.length - 1}
        className={`absolute right-3 top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white shadow-lg backdrop-blur transition disabled:hidden md:grid ${controlState}`}
        aria-label="Next page"
      >
        <ChevronRight className="size-6" />
      </button>

      <div
        className={`absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-zinc-950/85 px-3 py-2 shadow-xl backdrop-blur transition duration-200 ${controlState}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto max-w-5xl space-y-2">
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {pages.map((item, index) => (
              <button
                key={item.id ?? index}
                onClick={() => {
                  showControls();
                  onPageChange(index);
                }}
                className={`relative h-20 w-14 shrink-0 overflow-hidden rounded border-2 ${
                  index === page ? "border-white" : "border-white/20 hover:border-white/60"
                }`}
                aria-label={`Open page ${index + 1}`}
              >
                <img src={item.image} alt="" className="size-full object-cover" />
                <span className="absolute bottom-0 right-0 bg-black/70 px-1 text-[10px]">
                  {index + 1}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
