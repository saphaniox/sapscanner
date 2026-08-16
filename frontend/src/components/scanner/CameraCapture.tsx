import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, Images, RefreshCcw, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CameraCapture({
  onCapture,
  onClose,
  captured,
}: {
  onCapture: (dataUrls: string[]) => void;
  onClose: () => void;
  captured: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<string | null>(null);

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

  function shoot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    setShot(canvas.toDataURL("image/jpeg", 0.95));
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
    onCapture(urls);
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-dark text-surface-dark-foreground">
      {shot ? (
        <>
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={() => setShot(null)}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label="Discard photo"
            >
              <X className="size-5" />
            </button>
            <p className="text-sm opacity-80">Happy with this page?</p>
            <span className="size-9" />
          </div>
          <div className="flex-1 overflow-hidden p-4">
            <img src={shot} alt="Captured page preview" className="size-full rounded-lg object-contain" />
          </div>
          <div className="flex items-center justify-center gap-3 px-6 py-8">
            <Button variant="secondary" onClick={() => setShot(null)}>
              <RotateCcw className="size-4" /> Retake
            </Button>
            <Button
              onClick={() => {
                const taken = shot;
                setShot(null);
                onCapture([taken]);
              }}
            >
              <Check className="size-4" /> Use photo
            </Button>
          </div>
        </>
      ) : (
      <>
      <div className="flex items-center justify-between px-4 py-4">
        <button onClick={onClose} className="rounded-md p-2 hover:bg-white/10" aria-label="Close camera">
          <X className="size-5" />
        </button>
        <p className="text-sm opacity-80">
          {captured > 0 ? `${captured} page${captured > 1 ? "s" : ""} captured` : "Align the document"}
        </p>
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
        {error && (
          <p className="absolute inset-x-6 bottom-6 rounded-md bg-black/60 p-3 text-center text-sm">
            {error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-6 px-8 py-8">
        <label className="flex cursor-pointer flex-col items-center gap-1 text-xs opacity-85">
          <Images className="size-6" />
          Import
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => importFiles(e.target.files)}
          />
        </label>
        <button
          onClick={shoot}
          aria-label="Capture page"
          className="flex size-18 items-center justify-center rounded-full border-4 border-white/70 bg-white/15 transition hover:bg-white/25"
        >
          <Camera className="size-7" />
        </button>
        <Button variant="secondary" onClick={onClose} disabled={captured === 0}>
          Done
        </Button>
      </div>
      </>
      )}
    </div>
  );
}