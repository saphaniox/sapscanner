import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  Maximize2,
  PencilLine,
  RotateCw,
  ScanText,
  Scissors,
  Trash2,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { AnnotationLayer } from "@/components/scanner/AnnotationLayer";
import { AppShell } from "@/components/scanner/AppShell";
import { ExportDialog } from "@/components/scanner/ExportDialog";
import { FullscreenDocumentViewer } from "@/components/scanner/FullscreenDocumentViewer";
import { SignaturePad } from "@/components/scanner/SignaturePad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { renderPage } from "@/controllers/imaging";
import { recognise } from "@/controllers/ocr";
import { downloadImage, downloadText, exportPdf } from "@/controllers/pdf";
import { deleteDoc, getDoc, saveDoc, splitDoc } from "@/models/document";
import {
  DEFAULT_ADJUSTMENTS,
  FILTERS,
  newId,
  type Adjustments,
  type Annotation,
  type FilterId,
  type ScanDoc,
  type ScanPage,
} from "@/models/types";

export const Route = createFileRoute("/doc/$docId")({
  head: () => ({
    meta: [
      { title: "Document — SapScanner" },
      {
        name: "description",
        content:
          "Edit scanned pages: reorder, rotate, retouch, sign, annotate, extract text with OCR and export secure PDFs.",
      },
      { property: "og:title", content: "Document — SapScanner" },
      {
        property: "og:description",
        content: "Reorder pages, sign, run OCR and export polished PDFs from your scans.",
      },
    ],
  }),
  component: DocumentRoute,
});

function DocumentRoute() {
  const { docId } = Route.useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<ScanDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [batchOcr, setBatchOcr] = useState<string | null>(null);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  useEffect(() => {
    getDoc(docId).then((found) => {
      setDoc(found);
      setFullscreenOpen(Boolean(found?.pages.length));
      setLoading(false);
    });
  }, [docId]);

  const page = doc?.pages[active];
  const adjust = page?.adjust ?? DEFAULT_ADJUSTMENTS;

  async function persist(next: ScanDoc) {
    const saved = await saveDoc(next);
    setDoc(saved);
    return saved;
  }

  async function updatePage(patch: Partial<ScanPage>) {
    if (!doc || !page) return;
    setBusy(true);
    try {
      const rendered = await renderPage({ ...page, ...patch });
      await persist({
        ...doc,
        pages: doc.pages.map((p, i) => (i === active ? rendered : p)),
      });
    } finally {
      setBusy(false);
    }
  }

  function setAnnotations(next: Annotation[]) {
    if (!doc) return;
    setDoc({
      ...doc,
      pages: doc.pages.map((p, i) => (i === active ? { ...p, annotations: next } : p)),
    });
  }

  async function commitAnnotations() {
    if (!page) return;
    await updatePage({ annotations: page.annotations ?? [] });
  }

  async function movePage(dir: -1 | 1) {
    if (!doc) return;
    const target = active + dir;
    if (target < 0 || target >= doc.pages.length) return;
    const pages = [...doc.pages];
    const tmp = pages[active]!;
    pages[active] = pages[target]!;
    pages[target] = tmp;
    setActive(target);
    await persist({ ...doc, pages });
  }

  async function duplicatePage() {
    if (!doc || !page) return;
    const pages = [...doc.pages];
    pages.splice(active + 1, 0, { ...page, id: newId() });
    await persist({ ...doc, pages });
    toast.success("Page duplicated");
  }

  async function removePageAt(index: number) {
    if (!doc) return;
    const pages = doc.pages.filter((_, i) => i !== index);
    if (!pages.length) {
      await deleteDoc(doc.id);
      toast.success("Document moved to recycle bin");
      navigate({ to: "/files" });
      return;
    }
    setActive((current) => {
      const next = index < current ? current - 1 : current;
      return Math.min(Math.max(0, next), pages.length - 1);
    });
    await persist({ ...doc, pages });
    toast.success("Page deleted");
  }

  async function deleteDocument() {
    if (!doc) return;
    await deleteDoc(doc.id);
    toast.success("Moved to recycle bin");
    navigate({ to: "/files" });
  }

  function removeAnnotation(id: string) {
    if (!page) return;
    setAnnotations((page.annotations ?? []).filter((annotation) => annotation.id !== id));
  }

  async function splitHere() {
    if (!doc || active === 0) return;
    const second = await splitDoc(doc, active);
    if (!second) return;
    toast.success("Document split in two");
    navigate({ to: "/" });
  }

  async function runOcr(index = active) {
    if (!doc) return null;
    const target = doc.pages[index];
    if (!target) return null;
    setOcrProgress(0);
    try {
      const text = await recognise(target.image, setOcrProgress);
      const saved = await persist({
        ...doc,
        pages: doc.pages.map((p, i) => (i === index ? { ...p, ocrText: text } : p)),
      });
      return saved;
    } finally {
      setOcrProgress(null);
    }
  }

  async function ocrAll() {
    if (!doc) return;
    setBatchOcr("Starting");
    try {
      let current = doc;
      for (let i = 0; i < current.pages.length; i++) {
        setBatchOcr(`Page ${i + 1} of ${current.pages.length}`);
        const text = await recognise(current.pages[i]!.image);
        current = await persist({
          ...current,
          pages: current.pages.map((p, idx) => (idx === i ? { ...p, ocrText: text } : p)),
        });
      }
      toast.success("Text extracted from every page");
    } catch {
      toast.error("Batch recognition failed");
    } finally {
      setBatchOcr(null);
    }
  }

  function addTextAnnotation() {
    if (!page) return;
    const next: Annotation = {
      id: newId(),
      type: "text",
      x: 0.1,
      y: 0.1,
      value: "Text",
      color: "#111827",
      size: 0.035,
    };
    setAnnotations([...(page.annotations ?? []), next]);
  }

  function addSignature(dataUrl: string) {
    if (!page) return;
    const next: Annotation = {
      id: newId(),
      type: "image",
      x: 0.55,
      y: 0.75,
      w: 0.32,
      h: 0.13,
      value: dataUrl,
    };
    setAnnotations([...(page.annotations ?? []), next]);
    toast.success("Drag the signature into place, then press Apply");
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

  if (loading) {
    return (
      <AppShell>
        <div className="flex justify-center py-24 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      </AppShell>
    );
  }

  if (!doc || !page) {
    return (
      <AppShell>
        <h1 className="text-2xl font-semibold">Document not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This scan may have been deleted from this device.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Back to library</Link>
        </Button>
      </AppShell>
    );
  }

  const annotations = page.annotations ?? [];
  const allText = doc.pages
    .map((p, i) => (p.ocrText ? `--- Page ${i + 1} ---\n${p.ocrText}` : ""))
    .filter(Boolean)
    .join("\n\n");

  return (
    <AppShell
      action={
        <div className="flex flex-wrap gap-2">
          <ConfirmDeleteButton
            variant="destructive"
            title="Move document to recycle bin?"
            description={`"${doc.title}" will move to the recycle bin. You can restore it later from Trash.`}
            confirmLabel="Move to bin"
            onConfirm={deleteDocument}
          >
            <Trash2 className="size-4" /> Delete
          </ConfirmDeleteButton>
          <Button
            variant="secondary"
            onClick={() => downloadImage(page.image, `${doc.title}-${active + 1}`)}
          >
            <Download className="size-4" /> JPG
          </Button>
          <Button variant="secondary" onClick={() => void openFullscreenPreview()}>
            <Maximize2 className="size-4" /> Full screen
          </Button>
          <ExportDialog doc={doc} />
        </div>
      }
    >
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Library
      </Link>

      <Input
        value={doc.title}
        onChange={(e) => setDoc({ ...doc, title: e.target.value })}
        onBlur={() => persist(doc)}
        className="mt-4 h-12 border-transparent bg-transparent px-0 text-2xl font-semibold shadow-none focus-visible:border-input focus-visible:px-3"
      />
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>
          {doc.pages.length} page{doc.pages.length > 1 ? "s" : ""} · updated{" "}
          {new Date(doc.updatedAt).toLocaleString()}
        </span>
        <Input
          value={doc.folder}
          onChange={(e) => setDoc({ ...doc, folder: e.target.value })}
          onBlur={() => persist(doc)}
          aria-label="Folder"
          className="h-8 w-40 text-xs"
        />
        <Input
          value={(doc.tags ?? []).join(", ")}
          onChange={(e) =>
            setDoc({
              ...doc,
              tags: e.target.value
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }
          onBlur={() => persist(doc)}
          placeholder="tags, comma separated"
          aria-label="Tags"
          className="h-8 w-56 text-xs"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="space-y-4">
          <div className="panel relative overflow-hidden bg-surface-dark p-3">
            <AnnotationLayer
              image={page.image}
              alt={`Page ${active + 1}`}
              annotations={annotations}
              onChange={setAnnotations}
              onCommit={commitAnnotations}
            />
            <Button
              size="sm"
              variant="secondary"
              className="absolute right-4 top-4 bg-background/90 shadow-sm"
              onClick={() => void openFullscreenPreview()}
            >
              <Maximize2 className="size-4" /> Full screen
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => movePage(-1)}
              disabled={active === 0}
            >
              <ChevronLeft className="size-4" /> Move left
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => movePage(1)}
              disabled={active === doc.pages.length - 1}
            >
              Move right <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updatePage({ rotation: (page.rotation + 90) % 360 })}
              disabled={busy}
            >
              <RotateCw className="size-4" /> Rotate
            </Button>
            <Button variant="secondary" size="sm" onClick={duplicatePage}>
              <Copy className="size-4" /> Duplicate
            </Button>
            <Button variant="secondary" size="sm" onClick={splitHere} disabled={active === 0}>
              <Scissors className="size-4" /> Split here
            </Button>
            <ConfirmDeleteButton
              size="sm"
              title={`Delete page ${active + 1}?`}
              description={
                doc.pages.length === 1
                  ? "This is the only page, so the whole document will move to the recycle bin."
                  : "This page will be removed from the document."
              }
              confirmLabel="Delete page"
              onConfirm={() => removePageAt(active)}
            >
              <Trash2 className="size-4" /> Delete page
            </ConfirmDeleteButton>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => updatePage({ filter: f.id as FilterId })}
                disabled={busy}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  page.filter === f.id
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-secondary"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="panel space-y-4 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Retouch</h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => updatePage({ adjust: DEFAULT_ADJUSTMENTS })}
                disabled={busy}
              >
                Reset
              </Button>
            </div>
            {(
              [
                ["brightness", "Brightness"],
                ["contrast", "Contrast"],
                ["sharpen", "Sharpness"],
              ] as Array<[keyof Adjustments, string]>
            ).map(([key, label]) => (
              <div key={key} className="grid gap-1.5">
                <Label className="text-xs">
                  {label} · {adjust[key]}
                </Label>
                <Slider
                  value={[adjust[key]]}
                  min={key === "sharpen" ? 0 : -100}
                  max={100}
                  step={5}
                  disabled={busy}
                  onValueCommit={([v]) => updatePage({ adjust: { ...adjust, [key]: v ?? 0 } })}
                  onValueChange={([v]) =>
                    setDoc({
                      ...doc,
                      pages: doc.pages.map((p, i) =>
                        i === active ? { ...p, adjust: { ...adjust, [key]: v ?? 0 } } : p,
                      ),
                    })
                  }
                />
              </div>
            ))}
          </div>

          <div className="panel space-y-3 p-4">
            <h2 className="text-sm font-semibold">Sign &amp; annotate</h2>
            <div className="flex flex-wrap gap-2">
              <SignaturePad onApply={addSignature} />
              <Button variant="secondary" size="sm" onClick={addTextAnnotation}>
                <Type className="size-4" /> Add text
              </Button>
              <Button size="sm" onClick={commitAnnotations} disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : null} Apply to page
              </Button>
            </div>
            {annotations.length ? (
              <div className="space-y-2">
                {annotations.map((a) => {
                  if (a.type === "text") {
                    return (
                      <div key={a.id} className="flex gap-2">
                        <Input
                          value={a.value}
                          onChange={(e) =>
                            setAnnotations(
                              annotations.map((x) =>
                                x.id === a.id ? { ...x, value: e.target.value } : x,
                              ),
                            )
                          }
                          className="h-9 text-sm"
                          aria-label="Annotation text"
                        />
                        <input
                          type="color"
                          value={a.color}
                          aria-label="Annotation colour"
                          onChange={(e) =>
                            setAnnotations(
                              annotations.map((x) =>
                                x.id === a.id ? { ...x, color: e.target.value } : x,
                              ),
                            )
                          }
                          className="h-9 w-10 rounded-md border border-input bg-card"
                        />
                        <ConfirmDeleteButton
                          size="icon"
                          aria-label="Delete annotation"
                          title="Delete this annotation?"
                          description="This text annotation will be removed from the page."
                          onConfirm={() => removeAnnotation(a.id)}
                        >
                          <Trash2 className="size-4" />
                        </ConfirmDeleteButton>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={a.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-border p-2"
                    >
                      <span className="text-sm">Signature annotation</span>
                      <ConfirmDeleteButton
                        size="icon"
                        aria-label="Delete signature"
                        title="Delete this signature?"
                        description="This signature will be removed from the page."
                        onConfirm={() => removeAnnotation(a.id)}
                      >
                        <Trash2 className="size-4" />
                      </ConfirmDeleteButton>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Signatures and text are draggable on the page, then applied permanently.
              </p>
            )}
          </div>

          <div className="panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Recognised text (OCR)</h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    runOcr().then((saved) =>
                      saved
                        ? toast.success(
                            saved.pages[active]?.ocrText ? "Text extracted" : "No text found",
                          )
                        : null,
                    )
                  }
                  disabled={ocrProgress !== null || batchOcr !== null}
                >
                  {ocrProgress !== null ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> {ocrProgress}%
                    </>
                  ) : (
                    <>
                      <ScanText className="size-4" /> This page
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={ocrAll}
                  disabled={batchOcr !== null || ocrProgress !== null}
                >
                  {batchOcr ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> {batchOcr}
                    </>
                  ) : (
                    <>
                      <ScanText className="size-4" /> All pages
                    </>
                  )}
                </Button>
                {allText ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => downloadText(allText, doc.title)}
                  >
                    <Download className="size-4" /> .txt
                  </Button>
                ) : null}
              </div>
            </div>
            <Textarea
              value={page.ocrText ?? ""}
              onChange={(e) =>
                setDoc({
                  ...doc,
                  pages: doc.pages.map((p, i) =>
                    i === active ? { ...p, ocrText: e.target.value } : p,
                  ),
                })
              }
              onBlur={() => persist(doc)}
              placeholder="Run text recognition to extract the words on this page."
              className="mt-3 min-h-32 font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid auto-rows-min grid-cols-3 content-start gap-2 lg:grid-cols-2">
          {doc.pages.map((p, i) => (
            <div
              key={p.id}
              className={`relative overflow-hidden rounded-md border-2 transition ${
                i === active ? "border-accent" : "border-border hover:border-accent/50"
              }`}
            >
              <button className="block w-full" onClick={() => setActive(i)}>
                <img
                  src={p.image}
                  alt={`Page ${i + 1}`}
                  className="aspect-3/4 w-full object-cover"
                />
              </button>
              <span className="absolute bottom-1 right-1 rounded bg-surface-dark/80 px-1.5 text-[10px] text-surface-dark-foreground">
                {i + 1}
              </span>
              <ConfirmDeleteButton
                size="icon"
                className="absolute right-1 top-1 h-7 w-7 bg-background/90 text-foreground shadow-sm hover:bg-destructive hover:text-destructive-foreground"
                aria-label={`Delete page ${i + 1}`}
                title={`Delete page ${i + 1}?`}
                description={
                  doc.pages.length === 1
                    ? "This is the only page, so the whole document will move to the recycle bin."
                    : "This page will be removed from the document."
                }
                confirmLabel="Delete page"
                onConfirm={() => removePageAt(i)}
              >
                <Trash2 className="size-3.5" />
              </ConfirmDeleteButton>
            </div>
          ))}
        </div>
      </div>

      <FullscreenDocumentViewer
        open={fullscreenOpen}
        title={doc.title}
        pages={doc.pages}
        page={active}
        onPageChange={setActive}
        onClose={() => void closeFullscreenPreview()}
        immersive
        defaultControlsVisible={false}
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={() => void closeFullscreenPreview()}>
              <PencilLine className="size-4" /> Edit
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => downloadImage(page.image, `${doc.title}-${active + 1}`)}
            >
              <Download className="size-4" /> JPG
            </Button>
            <Button
              size="sm"
              onClick={() =>
                exportPdf(doc)
                  .then(() => toast.success("PDF exported"))
                  .catch(() => toast.error("Export failed"))
              }
            >
              <Download className="size-4" /> PDF
            </Button>
          </>
        }
      />
    </AppShell>
  );
}
