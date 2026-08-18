import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderInput,
  Loader2,
  Lock,
  Maximize2,
  Printer,
  Share2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileShell } from "@/views/MobileShell";
import {
  PasswordRequired,
  extractText,
  onLaunchFiles,
  openFile,
  takeSharedFile,
  type OpenedDoc,
} from "@/controllers/viewer";
import { FullscreenDocumentViewer } from "@/components/scanner/FullscreenDocumentViewer";
import { downloadBlob, printBlob } from "@/controllers/pdf";
import { createDoc, saveDoc } from "@/models/document";
import { newId } from "@/models/types";

/** Read any document received from another app (WhatsApp, email, Files…). */
export function ViewerView() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<OpenedDoc | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [text, setText] = useState<string | null>(null);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const load = useCallback(async (next: File, pass?: string) => {
    setBusy(true);
    setStatus("Opening…");
    setText(null);
    try {
      const opened = await openFile(
        next,
        pass ? { password: pass, onProgress: setStatus } : { onProgress: setStatus },
      );
      setFile(next);
      setDoc(opened);
      setPage(0);
      setZoom(1);
      setNeedsPassword(false);
      setPassword("");
    } catch (error) {
      if (error instanceof PasswordRequired) {
        setFile(next);
        setDoc(null);
        setNeedsPassword(true);
      } else {
        toast.error(error instanceof Error ? error.message : "Could not open that file");
      }
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    onLaunchFiles((launched) => void load(launched));
    void takeSharedFile().then((shared) => {
      if (shared) void load(shared);
    });
  }, [load]);

  async function saveToLibrary() {
    if (!doc?.pages.length) {
      toast.error("Only page-based documents can be saved to your library");
      return;
    }
    const saved = await saveDoc({
      ...createDoc(
        doc.pages.map((p) => ({
          id: newId(),
          image: p.image,
          original: p.image,
          width: p.width,
          height: p.height,
          filter: "original" as const,
          rotation: 0,
          corners: null,
        })),
        doc.name.replace(/\.[^.]+$/, ""),
      ),
      source: "import",
    });
    toast.success("Saved to your library");
    navigate({ to: "/doc/$docId", params: { docId: saved.id } });
  }

  async function grabText() {
    if (!file) return;
    setBusy(true);
    setStatus("Extracting text…");
    try {
      if (doc?.kind === "pdf") {
        const found = await extractText(file, password || undefined);
        setText(found.trim() || "No selectable text found — run OCR from the document editor.");
      } else if (doc?.kind === "text") {
        setText(doc.text ?? "");
      } else {
        const { recognise } = await import("@/controllers/ocr");
        setText(
          await recognise(doc!.pages[page]!.image, (pct) => setStatus(`Reading text ${pct}%`)),
        );
      }
    } catch {
      toast.error("Could not extract text");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  async function share() {
    if (!file) return;
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: file.name }).catch(() => undefined);
    } else {
      downloadBlob(file, file.name);
    }
  }

  async function openFullscreenPreview() {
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

  const current = doc?.pages[page];

  return (
    <MobileShell
      title="Reader"
      subtitle="Open PDFs, images and text shared from any app"
      action={
        <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
          <Upload className="size-4" /> Open file
        </Button>
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*,text/plain"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) void load(picked);
          e.target.value = "";
        }}
      />

      {busy ? (
        <p className="panel flex items-center gap-2 p-4 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {status ?? "Working…"}
        </p>
      ) : null}

      {needsPassword ? (
        <div className="panel mt-4 space-y-3 p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Lock className="size-4 text-primary" /> This PDF is locked
          </p>
          <Input
            type="password"
            value={password}
            placeholder="Document password"
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button size="sm" onClick={() => file && void load(file, password)} disabled={!password}>
            Unlock and read
          </Button>
        </div>
      ) : null}

      {!doc && !busy && !needsPassword ? (
        <div
          className="panel mt-4 flex flex-col items-center gap-3 border-dashed p-10 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void load(dropped);
          }}
        >
          <FileText className="size-8 text-primary" />
          <p className="text-sm font-medium">Nothing open yet</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Pick a file, drop one here, or share a document to SapScanner from WhatsApp, email or
            your file manager — installed as an app it appears in the “Open with” list.
          </p>
          <Button size="sm" onClick={() => inputRef.current?.click()}>
            <Upload className="size-4" /> Choose a document
          </Button>
        </div>
      ) : null}

      {doc ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-auto truncate text-sm font-medium">{doc.name}</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={saveToLibrary}
              disabled={!doc.pages.length}
            >
              <FolderInput className="size-4" /> Save
            </Button>
            <Button size="sm" variant="secondary" onClick={grabText}>
              <FileText className="size-4" /> Text
            </Button>
            <Button size="sm" variant="secondary" onClick={() => file && printBlob(file)}>
              <Printer className="size-4" /> Print
            </Button>
            <Button size="sm" variant="secondary" onClick={share}>
              <Share2 className="size-4" /> Share
            </Button>
            {doc.pages.length ? (
              <Button size="sm" variant="secondary" onClick={() => void openFullscreenPreview()}>
                <Maximize2 className="size-4" /> Full screen
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={() => file && downloadBlob(file, file.name)}>
              <Download className="size-4" />
            </Button>
          </div>

          {doc.kind === "text" ? (
            <pre className="panel mt-4 max-h-[70vh] overflow-auto p-4 text-xs whitespace-pre-wrap">
              {doc.text}
            </pre>
          ) : (
            <>
              <div className="panel mt-4 flex items-center gap-2 p-2 text-xs">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Previous page"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="min-w-20 text-center">
                  Page {page + 1} / {doc.pages.length}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Next page"
                  onClick={() => setPage((p) => Math.min(doc.pages.length - 1, p + 1))}
                  disabled={page >= doc.pages.length - 1}
                >
                  <ChevronRight className="size-4" />
                </Button>
                <span className="ml-auto flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  >
                    <ZoomOut className="size-4" />
                  </Button>
                  {Math.round(zoom * 100)}%
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
                  >
                    <ZoomIn className="size-4" />
                  </Button>
                </span>
              </div>

              <div className="panel mt-3 max-h-[70vh] overflow-auto bg-surface-dark p-3">
                {current ? (
                  <img
                    src={current.image}
                    alt={`${doc.name} page ${page + 1}`}
                    style={{ width: `${zoom * 100}%` }}
                    className="mx-auto block rounded-md"
                  />
                ) : null}
              </div>
            </>
          )}

          {text !== null ? (
            <div className="panel mt-4 p-4">
              <p className="text-sm font-semibold">Extracted text</p>
              <pre className="mt-2 max-h-64 overflow-auto text-xs whitespace-pre-wrap">{text}</pre>
            </div>
          ) : null}

          {doc.pages.length ? (
            <FullscreenDocumentViewer
              open={fullscreenOpen}
              title={doc.name}
              pages={doc.pages}
              page={page}
              onPageChange={setPage}
              onClose={() => void closeFullscreenPreview()}
            />
          ) : null}
        </>
      ) : null}
    </MobileShell>
  );
}
