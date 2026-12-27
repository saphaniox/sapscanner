import { useMemo, useRef, useState } from "react";
import {
  Download,
  FileArchive,
  FolderOpen,
  FolderTree,
  HardDrive,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MobileShell } from "@/views/MobileShell";
import { downloadBlob } from "@/controllers/pdf";
import {
  compressAny,
  fileKind,
  formatBytes,
  packResults,
  pickDirectory,
  pickedFromInput,
  type CompressLevel,
  type CompressResult,
  type PickedFile,
} from "@/controllers/compress";

const LEVELS: Array<{ value: CompressLevel; label: string }> = [
  { value: "light", label: "Light — barely any change" },
  { value: "balanced", label: "Balanced — about 65% smaller" },
  { value: "strong", label: "Strong — about 80% smaller" },
  { value: "extreme", label: "Maximum — about 90% smaller" },
];

/** Shrink single files, whole folders or an entire drive without leaving the device. */
export function CompressView() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const [level, setLevel] = useState<CompressLevel>("extreme");
  const [includeVideos, setIncludeVideos] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [results, setResults] = useState<CompressResult[]>([]);
  const [packing, setPacking] = useState(false);

  const totalBefore = results.reduce((n, r) => n + r.before, 0);
  const totalAfter = results.reduce((n, r) => n + r.after, 0);
  const selectedBytes = useMemo(() => picked.reduce((n, p) => n + p.file.size, 0), [picked]);
  const folders = useMemo(
    () => new Set(picked.map((p) => p.path.split("/").slice(0, -1).join("/")).filter(Boolean)).size,
    [picked],
  );

  const queue = useMemo(
    () => (includeVideos ? picked : picked.filter((p) => fileKind(p.file) !== "video")),
    [picked, includeVideos],
  );

  function accept(next: PickedFile[]) {
    setPicked(next);
    setResults([]);
  }

  async function openDrive() {
    try {
      setProgress("Reading folder…");
      const found = await pickDirectory((message) => setProgress(message));
      accept(found);
      toast.success(`${found.length} files found`);
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError") {
        toast.error(error instanceof Error ? error.message : "That folder could not be read");
      }
    } finally {
      setProgress(null);
    }
  }

  async function run() {
    setBusy(true);
    setResults([]);
    const done: CompressResult[] = [];
    try {
      for (const [index, entry] of queue.entries()) {
        const folder = entry.path.split("/").slice(0, -1).join("/");
        setProgress(`${entry.file.name} (${index + 1}/${queue.length})`);
        try {
          const result = await compressAny(entry.file, level, (message, pct) =>
            setProgress(`${message} — ${index + 1}/${queue.length}${pct ? ` · ${pct}%` : ""}`),
          );
          done.push({ ...result, folder });
          setResults([...done]);
        } catch (error) {
          toast.error(
            `${entry.file.name}: ${error instanceof Error ? error.message : "could not be compressed"}`,
          );
        }
      }
      if (done.length)
        toast.success(`${done.length} file${done.length === 1 ? "" : "s"} compressed`);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function downloadAll() {
    setPacking(true);
    try {
      const blob = await packResults(results, (message) => setProgress(message));
      downloadBlob(blob, `sapscanner-compressed-${new Date().toISOString().slice(0, 10)}.zip`);
      toast.success("Archive saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not build the archive");
    } finally {
      setPacking(false);
      setProgress(null);
    }
  }

  return (
    <MobileShell
      title="Compress"
      subtitle="Shrink files, folders or a whole drive right here on your device"
    >
      <div className="panel space-y-4 p-4">
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => accept(pickedFromInput(e.target.files))}
        />
        <input
          ref={folderRef}
          type="file"
          multiple
          className="hidden"
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          {...({ webkitdirectory: "", directory: "" } as any)}
          onChange={(e) => accept(pickedFromInput(e.target.files))}
        />

        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Files
          </Button>
          <Button variant="secondary" onClick={() => folderRef.current?.click()}>
            <FolderOpen className="size-4" /> Folder
          </Button>
          <Button variant="secondary" onClick={openDrive}>
            <HardDrive className="size-4" /> Whole drive
          </Button>
        </div>

        {picked.length ? (
          <>
            <p className="flex flex-wrap items-center gap-x-2 text-sm">
              <FolderTree className="size-4 text-primary" />
              <span className="font-medium">
                {picked.length} file{picked.length === 1 ? "" : "s"}
              </span>
              <span className="text-muted-foreground">
                · {formatBytes(selectedBytes)}
                {folders ? ` · ${folders} folder${folders === 1 ? "" : "s"}` : ""}
              </span>
            </p>
            <ConfirmDeleteButton
              size="sm"
              variant="secondary"
              title="Clear selected files?"
              description="This removes the selected files from the compression queue. The original files on your device are not deleted."
              confirmLabel="Clear selection"
              onConfirm={() => {
                setPicked([]);
                setResults([]);
                toast.success("Compression queue cleared");
              }}
            >
              <Trash2 className="size-4" /> Clear selected
            </ConfirmDeleteButton>
            <ul className="max-h-48 space-y-1 overflow-y-auto">
              {picked.slice(0, 400).map((entry, i) => (
                <li
                  key={`${entry.path}-${i}`}
                  className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
                >
                  <span className="truncate">
                    {entry.path} · {formatBytes(entry.file.size)} · {fileKind(entry.file)}
                  </span>
                  <button
                    aria-label={`Remove ${entry.file.name}`}
                    onClick={() => setPicked((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
              {picked.length > 400 ? (
                <li className="text-xs text-muted-foreground">…and {picked.length - 400} more</li>
              ) : null}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Pick single files, a folder, or grant access to a whole drive. Photos, videos and PDFs
            are re-encoded; everything else is packed losslessly. Nothing leaves this device.
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="level">How small?</Label>
          <Select value={level} onValueChange={(v) => setLevel(v as CompressLevel)}>
            <SelectTrigger id="level">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEVELS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <Label htmlFor="videos" className="text-sm font-normal">
            Include videos
            <span className="block text-xs text-muted-foreground">
              Videos re-encode in real time, so large batches take a while.
            </span>
          </Label>
          <Switch id="videos" checked={includeVideos} onCheckedChange={setIncludeVideos} />
        </div>

        <Button className="w-full" disabled={!queue.length || busy} onClick={run}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <FileArchive className="size-4" />}
          {busy
            ? (progress ?? "Working…")
            : queue.length > 1
              ? `Compress ${queue.length} files`
              : "Compress"}
        </Button>
        {!busy && progress ? <p className="text-xs text-muted-foreground">{progress}</p> : null}
      </div>

      {results.length ? (
        <div className="panel mt-4 space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              {formatBytes(totalBefore)} → {formatBytes(totalAfter)} ·{" "}
              {Math.max(0, Math.round((1 - totalAfter / Math.max(1, totalBefore)) * 100))}% saved
            </p>
            <Button size="sm" variant="secondary" disabled={packing} onClick={downloadAll}>
              {packing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              Download all (.zip)
            </Button>
          </div>
          <ul className="max-h-[60vh] space-y-3 overflow-y-auto">
            {results.map((result, i) => (
              <li
                key={`${result.folder}-${result.name}-${i}`}
                className="flex items-center gap-3 rounded-lg border border-border p-2"
              >
                {result.kind === "image" && result.preview ? (
                  <img src={result.preview} alt="" className="size-12 rounded object-cover" />
                ) : (
                  <span className="flex size-12 items-center justify-center rounded bg-secondary">
                    <FileArchive className="size-5 text-muted-foreground" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{result.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {result.folder ? `${result.folder} · ` : ""}
                    {formatBytes(result.before)} → {formatBytes(result.after)} · {result.saved}%
                    smaller
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => downloadBlob(result.blob, result.name)}
                >
                  <Download className="size-4" /> Save
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${result.name} from results`}
                  onClick={() => setResults((prev) => prev.filter((_, idx) => idx !== i))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </MobileShell>
  );
}
