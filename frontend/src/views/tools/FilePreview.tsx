import { useEffect, useState } from "react";
import { Eye, FileText, Loader2, Maximize2 } from "lucide-react";
import { FullscreenDocumentViewer } from "@/components/scanner/FullscreenDocumentViewer";
import { pdfPageCount, pdfToImages } from "@/controllers/pdfTools";
import { textFromDocx } from "@/controllers/office";
import { formatBytes } from "@/controllers/compress";

type Preview = { pages: string[]; pageCount?: number | undefined; text?: string | undefined };

/**
 * Shows what was actually picked before any tool touches it, so nobody converts
 * or edits the wrong file.
 */
export function FilePreview({ files }: { files: File[] }) {
  const [state, setState] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    async function build() {
      if (!files.length) {
        setState(null);
        return;
      }
      setFullscreenOpen(false);
      setPage(0);
      setLoading(true);
      setError(null);
      try {
        const first = files[0]!;
        const isPdf = first.type === "application/pdf" || /\.pdf$/i.test(first.name);
        const isDocx = /\.docx$/i.test(first.name);
        if (isPdf) {
          const [rendered, count] = await Promise.all([
            pdfToImages(first, { scale: 1, quality: 0.7, maxPages: 4 }),
            pdfPageCount(first).catch(() => undefined),
          ]);
          if (!cancelled) setState({ pages: rendered.map((p) => p.image), pageCount: count });
        } else if (isDocx) {
          const paragraphs = await textFromDocx(first);
          if (!cancelled) setState({ pages: [], text: paragraphs.join("\n\n").slice(0, 4000) });
        } else if (first.type.startsWith("image/")) {
          const shown = files.slice(0, 8).map((file) => {
            const url = URL.createObjectURL(file);
            urls.push(url);
            return url;
          });
          if (!cancelled) setState({ pages: shown });
        } else {
          if (!cancelled) setState({ pages: [] });
        }
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "This file could not be previewed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    build();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  if (!files.length) return null;

  const previewPages = (state?.pages ?? []).map((image, index) => ({
    id: `${files[0]?.name ?? "preview"}-${index}`,
    image,
  }));

  async function openFullscreenPreview(startPage = 0) {
    setPage(startPage);
    setFullscreenOpen(true);
    if (typeof document !== "undefined" && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  }

  async function closeFullscreenPreview() {
    setFullscreenOpen(false);
    if (typeof document !== "undefined" && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    }
  }

  return (
    <div className="rounded-lg border border-border bg-secondary/30 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Eye className="size-3.5" /> Preview - check this is the right file
        </p>
        {previewPages.length ? (
          <button
            onClick={() => void openFullscreenPreview()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-background"
          >
            <Maximize2 className="size-3.5" /> Full screen
          </button>
        ) : null}
      </div>
      <p className="mt-1 truncate text-sm font-medium">
        {files[0]!.name}
        <span className="ml-1 font-normal text-muted-foreground">
          {" "}
          - {formatBytes(files[0]!.size)}
          {state?.pageCount ? ` - ${state.pageCount} pages` : ""}
          {files.length > 1 ? ` - +${files.length - 1} more` : ""}
        </span>
      </p>

      {loading ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Rendering preview...
        </p>
      ) : error ? (
        <p className="mt-2 text-xs text-destructive">{error}</p>
      ) : state?.pages.length ? (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {state.pages.map((src, i) => (
            <button
              key={i}
              onClick={() => void openFullscreenPreview(i)}
              className="overflow-hidden rounded border border-border bg-card"
              aria-label={`Open preview ${i + 1} full screen`}
            >
              <img
                src={src}
                alt={`Preview ${i + 1}`}
                className="aspect-3/4 w-full object-contain"
              />
            </button>
          ))}
        </div>
      ) : state?.text ? (
        <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap rounded border border-border bg-card p-2 text-xs">
          {state.text}
        </pre>
      ) : (
        <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <FileText className="size-3.5" /> No visual preview for this format.
        </p>
      )}

      {previewPages.length ? (
        <FullscreenDocumentViewer
          open={fullscreenOpen}
          title={files[0]?.name ?? "Preview"}
          pages={previewPages}
          page={page}
          onPageChange={setPage}
          onClose={() => void closeFullscreenPreview()}
        />
      ) : null}
    </div>
  );
}
