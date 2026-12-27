import { useRef, useState } from "react";
import { PenLine } from "lucide-react";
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

/** Draw-and-stamp signature capture. Returns a transparent PNG data URL. */
export function SignaturePad({ onApply }: { onApply: (dataUrl: string) => void }) {
  const [open, setOpen] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);

  function ctxOf() {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#111827";
    return ctx;
  }

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvasRef.current!.width,
      y: ((e.clientY - rect.top) / rect.height) * canvasRef.current!.height,
    };
  }

  function clear() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    setDrawn(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setDrawn(false);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <PenLine className="size-4" /> Signature
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Draw your signature</DialogTitle>
          <DialogDescription>
            It is stamped onto the current page and stays on this device.
          </DialogDescription>
        </DialogHeader>
        <canvas
          ref={canvasRef}
          width={600}
          height={240}
          className="w-full touch-none rounded-md border border-input bg-card"
          onPointerDown={(e) => {
            drawing.current = true;
            const ctx = ctxOf();
            const p = pos(e);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            setDrawn(true);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const ctx = ctxOf();
            const p = pos(e);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }}
          onPointerUp={() => (drawing.current = false)}
          onPointerLeave={() => (drawing.current = false)}
        />
        <DialogFooter>
          <Button variant="ghost" onClick={clear}>
            Clear
          </Button>
          <Button
            disabled={!drawn}
            onClick={() => {
              onApply(canvasRef.current!.toDataURL("image/png"));
              setOpen(false);
              clear();
            }}
          >
            Add to page
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
