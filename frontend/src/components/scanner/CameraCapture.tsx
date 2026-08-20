import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, Images, Loader2, RefreshCcw, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { prepareScanCapture } from "@/controllers/scanCapture";

type PreviewShot = {
  raw: string;
  image: string;
};

export function CameraCapture({
  onCapture,
  onClose,
  captured,
  quiet = false,
  allowImport = true,
}: {
  onCapture: (dataUrls: string[]) => void | Promise<void>;
  onClose: () => void;
  captured: number;
  quiet?: boolean;
  allowImport?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewRunRef = useRef(0);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<PreviewShot | null>(null);
  const [queuedShots, setQueuedShots] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      setError(null);
      stop();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 2560 }, height: { ideal: 1440 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        setError("Camera unavailable. You can still import images from this device.");
      }
    }
    start();
    return () => {
      cancelled = true;
      stop();
    };
  }, [facing, stop]);

  async function stagePreview(raw: string, remaining: string[] = []) {
    const run = previewRunRef.current + 1;
    previewRunRef.current = run;
    setQueuedShots(remaining);
    setShot({ raw, image: raw });
    setPreviewError(null);
    setProcessing(true);

    try {
      const page = await prepareScanCapture(raw);
      if (previewRunRef.current === run) setShot({ raw: page.original, image: page.image });
    } catch {
      if (previewRunRef.current === run) {
        setPreviewError("Auto crop could not finish. You can still use the original photo.");
      }
    } finally {
      if (previewRunRef.current === run) setProcessing(false);
    }
  }

  function clearPreview() {
    previewRunRef.current += 1;
    setShot(null);
    setQueuedShots([]);
    setProcessing(false);
    setPreviewError(null);
  }

  function shoot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    void stagePreview(canvas.toDataURL("image/jpeg", 0.95));
  }

  async function importFiles(files: FileList | null) {
    if (!files?.length) return;
    const urls = await Promise.all(
      Array.from(files).map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(file);
          }),
      ),
    );
    await stagePreview(urls[0]!, urls.slice(1));
  }

  async function useCurrentShot() {
    if (!shot || processing || accepting) return;
    setAccepting(true);
    try {
      await onCapture([shot.raw]);
      const [next, ...rest] = queuedShots;
      if (next) await stagePreview(next, rest);
      else clearPreview();
    } catch {
      setPreviewError("This page could not be added. Please try again.");
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-surface-dark text-surface-dark-foreground">
      {shot ? (
        <>
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={clearPreview}
              className="rounded-md p-2 hover:bg-white/10 disabled:opacity-50"
              aria-label="Discard photo"
              disabled={accepting}
            >
              <X className="size-5" />
            </button>
            {quiet ? (
              <span className="size-9" />
            ) : (
              <div className="text-center">
                <p className="text-sm font-medium">Preview auto crop</p>
                <p className="text-xs opacity-70">
                  {queuedShots.length
                    ? `${queuedShots.length} more waiting`
                    : "Check before adding"}
                </p>
              </div>
            )}
            <span className="size-9" />
          </div>
          <div className="relative flex-1 overflow-hidden p-4">
            <img
              src={shot.image}
              alt="Auto-cropped page preview"
              className="size-full rounded-lg bg-black/30 object-contain"
            />
            {processing ? (
              <div className="absolute inset-4 grid place-items-center rounded-lg bg-black/45">
                <span className="flex items-center gap-2 rounded-md bg-black/70 px-3 py-2 text-sm">
                  <Loader2 className="size-4 animate-spin" /> Detecting edges
                </span>
              </div>
            ) : null}
            {previewError ? (
              <p className="absolute inset-x-8 bottom-8 rounded-md bg-black/70 p-3 text-center text-sm">
                {previewError}
              </p>
            ) : null}
          </div>
          <div className="flex items-center justify-center gap-3 px-6 py-8">
            <Button variant="secondary" onClick={clearPreview} disabled={accepting}>
              <RotateCcw className="size-4" /> Retake
            </Button>
            <Button onClick={useCurrentShot} disabled={processing || accepting}>
              {accepting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              Use page
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={onClose}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label="Close camera"
            >
              <X className="size-5" />
            </button>
            {quiet ? (
              <span className="size-9" />
            ) : (
              <p className="text-sm opacity-80">
                {captured > 0
                  ? `${captured} page${captured > 1 ? "s" : ""} captured`
                  : "Align the document"}
              </p>
            )}
            <button
              onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label="Switch camera"
            >
              <RefreshCcw className="size-5" />
            </button>
          </div>

          <div className="relative flex-1 overflow-hidden">
            <video ref={videoRef} playsInline muted className="size-full object-cover" />
            <div className="pointer-events-none absolute inset-6 rounded-lg border-2 border-dashed border-white/40" />
            <div className="pointer-events-none absolute inset-10 rounded-md border border-white/25" />
            {error ? (
              <p className="absolute inset-x-6 bottom-6 rounded-md bg-black/60 p-3 text-center text-sm">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-6 px-8 py-8">
            {allowImport ? (
              <label className="flex cursor-pointer flex-col items-center gap-1 text-xs opacity-85">
                <Images className="size-6" />
                Import
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void importFiles(e.target.files)}
                />
              </label>
            ) : (
              <span className="size-12" />
            )}
            <button
              onClick={shoot}
              aria-label="Capture page"
              className="flex size-18 items-center justify-center rounded-full border-4 border-white/70 bg-white/15 transition hover:bg-white/25"
            >
              <Camera className="size-7" />
            </button>
            <Button
              variant="secondary"
              size={quiet ? "icon" : "default"}
              onClick={onClose}
              disabled={captured === 0}
              aria-label="Done"
            >
              {quiet ? <Check className="size-4" /> : "Done"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
