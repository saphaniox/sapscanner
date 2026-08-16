import { useState } from "react";
import { FileText, Loader2, Lock, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { exportPdf, sharePdf } from "@/controllers/pdf";
import {
  DEFAULT_EXPORT_OPTIONS,
  type ExportOptions,
  type PdfPageSize,
  type ScanDoc,
} from "@/models/types";

const SIZE_LABELS: Array<{ id: PdfPageSize; label: string }> = [
  { id: "a4", label: "A4" },
  { id: "letter", label: "US Letter" },
  { id: "legal", label: "US Legal" },
  { id: "a5", label: "A5" },
  { id: "fit", label: "Fit to image" },
];

export function ExportDialog({ doc }: { doc: ScanDoc }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const [opts, setOpts] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);

  function patch(next: Partial<ExportOptions>) {
    setOpts((prev) => ({ ...prev, ...next }));
  }

  async function run(mode: "save" | "share") {
    setBusy(mode);
    try {
      if (mode === "share") {
        const shared = await sharePdf(doc, opts);
        toast.success(shared ? "Shared" : "Sharing unavailable — PDF downloaded");
      } else {
        await exportPdf(doc, opts);
        toast.success("PDF exported");
      }
      setOpen(false);
    } catch {
      toast.error("Export failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <FileText className="size-4" /> Export PDF
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Export PDF</DialogTitle>
          <DialogDescription>
            {doc.pages.length} page{doc.pages.length > 1 ? "s" : ""} · everything is generated on
            this device.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Page size</Label>
              <Select value={opts.size} onValueChange={(v) => patch({ size: v as PdfPageSize })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SIZE_LABELS.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Orientation</Label>
              <Select
                value={opts.orientation}
                onValueChange={(v) => patch({ orientation: v as ExportOptions["orientation"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="portrait">Portrait</SelectItem>
                  <SelectItem value="landscape">Landscape</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Margin · {opts.margin}pt</Label>
            <Slider
              value={[opts.margin]}
              min={0}
              max={72}
              step={4}
              onValueChange={([v]) => patch({ margin: v ?? 0 })}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="watermark">Watermark (optional)</Label>
            <Input
              id="watermark"
              value={opts.watermark}
              onChange={(e) => patch({ watermark: e.target.value })}
              placeholder="CONFIDENTIAL"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="pdf-password" className="flex items-center gap-1.5">
              <Lock className="size-3.5" /> Password protect (optional)
            </Label>
            <Input
              id="pdf-password"
              type="password"
              value={opts.password}
              onChange={(e) => patch({ password: e.target.value })}
              placeholder="Leave empty for no password"
            />
          </div>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              Page numbers
              <span className="block text-xs text-muted-foreground">Centred in the footer</span>
            </span>
            <Switch
              checked={opts.pageNumbers}
              onCheckedChange={(v) => patch({ pageNumbers: v })}
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              Searchable text layer
              <span className="block text-xs text-muted-foreground">
                Embeds OCR text invisibly so the PDF is searchable
              </span>
            </span>
            <Switch
              checked={opts.searchableText}
              onCheckedChange={(v) => patch({ searchableText: v })}
            />
          </label>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => run("share")} disabled={busy !== null}>
            {busy === "share" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Share2 className="size-4" />
            )}
            Share
          </Button>
          <Button onClick={() => run("save")} disabled={busy !== null}>
            {busy === "save" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileText className="size-4" />
            )}
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}