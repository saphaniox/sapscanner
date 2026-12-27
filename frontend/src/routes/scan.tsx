import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, Check, Loader2, RotateCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/scanner/AppShell";
import { CameraCapture } from "@/components/scanner/CameraCapture";
import { CropEditor } from "@/components/scanner/CropEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { renderPage } from "@/controllers/imaging";
import { prepareScanCapture } from "@/controllers/scanCapture";
import { createDoc, saveDoc } from "@/models/document";
import { FILTERS, type FilterId, type ScanPage } from "@/models/types";

export const Route = createFileRoute("/scan")({
  head: () => ({
    meta: [
      { title: "New scan — SapScanner" },
      {
        name: "description",
        content:
          "Capture or import pages, auto-detect document edges, adjust corners and apply scan filters.",
      },
      { property: "og:title", content: "New scan — SapScanner" },
      {
        property: "og:description",
        content: "Capture pages, crop with edge detection and apply professional scan filters.",
      },
    ],
  }),
  component: ScanPageRoute,
});

function ScanPageRoute() {
  const navigate = useNavigate();
  const [cameraOpen, setCameraOpen] = useState(true);
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");

  const current = pages[active];

  async function addCaptures(dataUrls: string[]) {
    setBusy(true);
    try {
      const added: ScanPage[] = [];
      for (const raw of dataUrls) {
        added.push(await prepareScanCapture(raw));
      }
      setPages((prev) => {
        setActive(prev.length);
        return [...prev, ...added];
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not process this page. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function update(patch: Partial<ScanPage>) {
    if (!current) return;
    setBusy(true);
    try {
      const next = await renderPage({ ...current, ...patch });
      setPages((prev) => prev.map((p, i) => (i === active ? next : p)));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not process this page. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  function removeCurrent() {
    setPages((prev) => prev.filter((_, i) => i !== active));
    setActive((i) => Math.max(0, i - 1));
  }

  async function save() {
    if (!pages.length) return;
    if (busy) return;
    setBusy(true);
    try {
      const doc = createDoc(pages, title.trim() || undefined);
      await saveDoc(doc);
      toast.success("Document saved");
      await navigate({ to: "/doc/$docId", params: { docId: doc.id } });
    } catch {
      toast.error("Could not save your document. Check available device storage and retry.");
    } finally {
      setBusy(false);
    }
  }

  if (cameraOpen) {
    return (
      <CameraCapture
        captured={pages.length}
        onCapture={addCaptures}
        onClose={() => {
          if (!pages.length) {
            navigate({ to: "/" });
            return;
          }
          setCameraOpen(false);
        }}
      />
    );
  }

  return (
    <AppShell
      action={
        <Button onClick={save} disabled={!pages.length || busy}>
          <Check className="size-4" /> Save document
        </Button>
      }
    >
      <h1 className="text-2xl font-semibold">Preview and crop</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Every page is auto-cropped first. Drag the corners only when you want to fine-tune it.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="panel p-4">
          {current ? (
            <>
              <CropEditor
                src={current.original}
                corners={
                  current.corners ?? [
                    { x: 0, y: 0 },
                    { x: 1, y: 0 },
                    { x: 1, y: 1 },
                    { x: 0, y: 1 },
                  ]
                }
                onChange={(corners) =>
                  setPages((prev) => prev.map((p, i) => (i === active ? { ...p, corners } : p)))
                }
              />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => update({})} disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null} Apply crop
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => update({ rotation: (current.rotation + 90) % 360 })}
                  disabled={busy}
                >
                  <RotateCw className="size-4" /> Rotate
                </Button>
                <Button variant="ghost" size="sm" onClick={removeCurrent}>
                  <Trash2 className="size-4" /> Remove page
                </Button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => update({ filter: f.id as FilterId })}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                      current.filter === f.id
                        ? "border-transparent bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-secondary"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">No pages left.</p>
          )}
        </div>

        <div className="space-y-4">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title"
          />
          <Button variant="secondary" className="w-full" onClick={() => setCameraOpen(true)}>
            <Camera className="size-4" /> Add pages
          </Button>
          <div className="grid auto-rows-min grid-cols-3 content-start gap-2 lg:grid-cols-2">
            {pages.map((page, i) => (
              <button
                key={page.id}
                onClick={() => setActive(i)}
                className={`overflow-hidden rounded-md border-2 transition ${
                  i === active ? "border-accent" : "border-border hover:border-accent/50"
                }`}
              >
                <img
                  src={page.image}
                  alt={`Page ${i + 1}`}
                  className="aspect-3/4 w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
