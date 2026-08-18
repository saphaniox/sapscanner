import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Download, FolderInput, Loader2, Printer, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { CameraCapture } from "@/components/scanner/CameraCapture";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FilePreview } from "@/views/tools/FilePreview";
import { listDocs } from "@/models/document";
import type { Tool } from "@/models/tools";
import type { ScanDoc } from "@/models/types";
import {
  downloadBlob,
  downloadImage,
  downloadText,
  outcomeToLibrary,
  outcomeToPdf,
  printBlob,
  runTool,
  type ToolOutcome,
} from "@/controllers/toolRunner";
import { dataUrlToImageFile, prepareScanCapture } from "@/controllers/scanCapture";

const ACCEPT: Record<Tool["input"], string> = {
  pdf: "application/pdf",
  pdfs: "application/pdf",
  image: "image/*",
  images: "image/*",
  text: "",
  none: "",
  doc: "",
  files: "",
  docx: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** Generic runner UI: collect files and options, run the controller, present results. */
export function ToolSheet({ tool, onClose }: { tool: Tool | null; onClose: () => void }) {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ToolOutcome | null>(null);
  const [docs, setDocs] = useState<ScanDoc[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);

  const multiple = tool?.input === "images" || tool?.input === "pdfs" || tool?.input === "files";
  const needsFiles = tool
    ? ["pdf", "pdfs", "image", "images", "docx", "files"].includes(tool.input)
    : false;
  const cameraEnabled = tool ? ["image", "images", "files"].includes(tool.input) : false;

  useEffect(() => {
    setFiles([]);
    setOutcome(null);
    setProgress(null);
    setBusy(false);
    setCameraOpen(false);
    setValues(Object.fromEntries((tool?.fields ?? []).map((f) => [f.key, f.defaultValue ?? ""])));
    if (tool?.input === "doc") listDocs().then(setDocs);
  }, [tool]);

  const ready = useMemo(() => {
    if (!tool) return false;
    if (needsFiles) return files.length > 0;
    if (tool.input === "text") return Boolean(values["body"]?.trim());
    return true;
  }, [tool, needsFiles, files, values]);

  async function addCameraCaptures(dataUrls: string[]) {
    if (!tool || !cameraEnabled) return;
    const stamp = Date.now();
    const capturedFiles: File[] = [];

    for (const [index, raw] of dataUrls.entries()) {
      const page = await prepareScanCapture(raw);
      capturedFiles.push(
        await dataUrlToImageFile(page.image, `sapscanner-camera-${stamp}-${index + 1}.jpg`),
      );
    }

    setFiles((prev) => (multiple ? [...prev, ...capturedFiles] : capturedFiles.slice(0, 1)));
    setOutcome(null);
    toast.success(
      `${capturedFiles.length} camera capture${capturedFiles.length === 1 ? "" : "s"} added`,
    );
  }

  async function run() {
    if (!tool) return;
    setBusy(true);
    setProgress("Working…");
    try {
      const result = await runTool(tool.id, {
        files,
        values,
        onProgress: (message, pct) => setProgress(pct ? `${message} ${pct}%` : message),
      });
      setOutcome(result);
      toast.success(result.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That did not work");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  if (!tool) return null;

  return (
    <>
      <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <tool.icon className="size-5 text-primary" /> {tool.label}
            </DialogTitle>
            <DialogDescription>{tool.description}</DialogDescription>
          </DialogHeader>

          {tool.input === "doc" ? (
            <div className="space-y-2">
              {docs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Scan or import a document first, then come back to this tool.
                </p>
              ) : (
                docs.map((doc) => (
                  <button
                    key={doc.id}
                    className="flex w-full items-center gap-3 rounded-lg border border-border p-2 text-left hover:bg-secondary/60"
                    onClick={() => {
                      onClose();
                      navigate({ to: "/doc/$docId", params: { docId: doc.id } });
                    }}
                  >
                    <img
                      src={doc.pages[0]?.image}
                      alt=""
                      className="size-12 rounded object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{doc.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {doc.pages.length} page{doc.pages.length === 1 ? "" : "s"}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {needsFiles ? (
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPT[tool.input]}
                    multiple={multiple}
                    className="hidden"
                    onChange={(e) => {
                      setFiles(Array.from(e.target.files ?? []));
                      setOutcome(null);
                    }}
                  />
                  <div className={cameraEnabled ? "grid gap-2 sm:grid-cols-2" : ""}>
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => fileRef.current?.click()}
                    >
                      <Upload className="size-4" />
                      {files.length
                        ? `${files.length} file${files.length === 1 ? "" : "s"} selected`
                        : multiple
                          ? "Choose files"
                          : "Choose a file"}
                    </Button>
                    {cameraEnabled ? (
                      <Button
                        variant="secondary"
                        className="w-full"
                        onClick={() => setCameraOpen(true)}
                      >
                        <Camera className="size-4" /> Open camera
                      </Button>
                    ) : null}
                  </div>
                  {cameraEnabled ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Camera captures open in preview first, then join this tool as scanned images.
                    </p>
                  ) : null}
                  {files.length ? (
                    <ul className="mt-2 space-y-1">
                      {files.map((file, i) => (
                        <li
                          key={`${file.name}-${i}`}
                          className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
                        >
                          <span className="truncate">{file.name}</span>
                          <button
                            aria-label={`Remove ${file.name}`}
                            onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                          >
                            <X className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {files.length ? (
                    <div className="mt-3">
                      <FilePreview files={files} />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {(tool.fields ?? []).map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={`field-${field.key}`}>{field.label}</Label>
                  {field.type === "select" ? (
                    <Select
                      value={values[field.key] ?? ""}
                      onValueChange={(v) => setValues((prev) => ({ ...prev, [field.key]: v }))}
                    >
                      <SelectTrigger id={`field-${field.key}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(field.options ?? []).map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : field.type === "textarea" ? (
                    <Textarea
                      id={`field-${field.key}`}
                      rows={6}
                      placeholder={field.placeholder}
                      value={values[field.key] ?? ""}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                    />
                  ) : (
                    <Input
                      id={`field-${field.key}`}
                      type={
                        field.type === "number"
                          ? "number"
                          : field.type === "password"
                            ? "password"
                            : "text"
                      }
                      placeholder={field.placeholder}
                      value={values[field.key] ?? ""}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                    />
                  )}
                </div>
              ))}

              {outcome ? (
                <div className="rounded-lg border border-border bg-secondary/40 p-3">
                  <p className="text-sm font-medium">{outcome.message}</p>
                  {outcome.images?.length ? (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {outcome.images.slice(0, 9).map((img, i) => (
                        <img
                          key={i}
                          src={img.image}
                          alt={`Result page ${i + 1}`}
                          className="aspect-3/4 w-full rounded border border-border object-cover"
                        />
                      ))}
                    </div>
                  ) : null}
                  {outcome.text ? (
                    <Textarea readOnly rows={6} value={outcome.text} className="mt-3 text-xs" />
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {outcome.blob ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          downloadBlob(outcome.blob!, outcome.filename ?? "sapscanner.pdf")
                        }
                      >
                        <Download className="size-4" /> Download{" "}
                        {(outcome.filename?.split(".").pop() ?? "pdf").toUpperCase()}
                      </Button>
                    ) : null}
                    {outcome.images?.length ? (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            outcome.images!.forEach((img, i) =>
                              downloadImage(img.image, `${tool.label}-${i + 1}`),
                            )
                          }
                        >
                          <Download className="size-4" /> Save images
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            const id = await outcomeToLibrary(outcome, tool.label);
                            toast.success("Saved to your library");
                            onClose();
                            navigate({ to: "/doc/$docId", params: { docId: id } });
                          }}
                        >
                          <FolderInput className="size-4" /> Save to library
                        </Button>
                      </>
                    ) : null}
                    {outcome.text ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          downloadText(outcome.text!, outcome.filename ?? "sapscanner")
                        }
                      >
                        <Download className="size-4" /> Save .txt
                      </Button>
                    ) : null}
                    {outcome.blob || outcome.images?.length || outcome.text ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => printBlob(await outcomeToPdf(outcome, tool.label))}
                      >
                        <Printer className="size-4" /> Print
                      </Button>
                    ) : null}
                    {outcome.docId ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          onClose();
                          navigate({ to: "/doc/$docId", params: { docId: outcome.docId! } });
                        }}
                      >
                        Open document
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {tool.input === "doc" ? null : (
            <DialogFooter>
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
              <Button onClick={run} disabled={!ready || busy}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                {busy ? (progress ?? "Working…") : outcome ? "Run again" : "Run tool"}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
      {cameraOpen ? (
        <CameraCapture
          captured={files.length}
          onCapture={addCameraCaptures}
          onClose={() => setCameraOpen(false)}
        />
      ) : null}
    </>
  );
}
