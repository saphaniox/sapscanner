import { loadImage } from "./imaging";
import { compressPdf } from "./pdfTools";
import { zipFiles } from "./zip";

export type CompressLevel = "light" | "balanced" | "strong" | "extreme";

export type CompressResult = {
  blob: Blob;
  name: string;
  kind: "image" | "video" | "pdf" | "archive";
  before: number;
  after: number;
  /** Percentage saved, 0-99. */
  saved: number;
  /** Preview data URL for images, object URL for video. */
  preview?: string;
  note?: string;
  /** Folder path this file came from, e.g. "Invoices/2026". */
  folder?: string;
};

/** A file plus the folder path it was picked from. */
export type PickedFile = { file: File; path: string };

const SKIP_DIR = /^(node_modules|\.git|\$RECYCLE\.BIN|System Volume Information|proc|sys|dev)$/i;

/** Turn a multi-file or folder <input> selection into paths we can keep. */
export function pickedFromInput(list: FileList | null): PickedFile[] {
  return Array.from(list ?? []).map((file) => ({
    file,
    path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
  }));
}

/**
 * Walk a folder — or an entire mounted drive — that the user grants access to,
 * collecting every readable file with its relative path.
 */
export async function pickDirectory(onProgress?: (message: string) => void): Promise<PickedFile[]> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (options?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker;
  if (!picker) {
    throw new Error(
      "This browser cannot open a whole folder. Use “Choose folder” instead, or try Chrome or Edge.",
    );
  }
  const root = await picker.call(window, { mode: "read" });
  const out: PickedFile[] = [];

  async function walk(dir: FileSystemDirectoryHandle, prefix: string) {
    const entries = (
      dir as unknown as {
        values: () => AsyncIterable<FileSystemHandle>;
      }
    ).values();
    for await (const handle of entries) {
      if (handle.kind === "directory") {
        if (SKIP_DIR.test(handle.name)) continue;
        await walk(handle as FileSystemDirectoryHandle, `${prefix}${handle.name}/`);
        continue;
      }
      try {
        const file = await (handle as FileSystemFileHandle).getFile();
        out.push({ file, path: `${prefix}${file.name}` });
        if (out.length % 25 === 0) onProgress?.(`Found ${out.length} files…`);
      } catch {
        // Unreadable or locked file — skip it and keep going.
      }
    }
  }

  await walk(root, `${root.name}/`);
  if (!out.length) throw new Error("That folder is empty or could not be read.");
  return out;
}

/** How much of the original size we aim to keep, per level. */
const TARGET: Record<CompressLevel, number> = {
  light: 0.6,
  balanced: 0.35,
  strong: 0.18,
  extreme: 0.1,
};

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function fileKind(file: File): "image" | "video" | "pdf" | "other" {
  const type = file.type;
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type === "application/pdf" || /\.pdf$/i.test(file.name)) return "pdf";
  if (/\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file.name)) return "video";
  if (/\.(jpe?g|png|webp|bmp|gif|heic)$/i.test(file.name)) return "image";
  return "other";
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not encode that image"))),
      type,
      quality,
    ),
  );
}

/**
 * Shrink a photo towards the target size. Quality is stepped down first (visually
 * lossless range) and only then are the pixel dimensions reduced, so text and
 * detail stay readable.
 */
export async function compressImageFile(
  file: File,
  level: CompressLevel = "extreme",
  onProgress?: (message: string, pct?: number) => void,
): Promise<CompressResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const targetBytes = file.size * TARGET[level];
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const draw = (scale: number) => {
      canvas.width = Math.max(16, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(16, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };

    let best: Blob | null = null;
    const scales = [1, 0.85, 0.7, 0.55, 0.42];
    const qualities = [0.82, 0.7, 0.6, 0.5, 0.42];
    outer: for (const [si, scale] of scales.entries()) {
      draw(scale);
      for (const quality of qualities) {
        onProgress?.("Compressing photo", Math.min(95, 20 + si * 18));
        const blob = await canvasToBlob(canvas, "image/jpeg", quality);
        if (!best || blob.size < best.size) best = blob;
        if (blob.size <= targetBytes) {
          best = blob;
          break outer;
        }
      }
    }
    const blob = best!;
    const preview = canvas.toDataURL("image/jpeg", 0.7);
    return {
      blob,
      name: file.name.replace(/\.[^.]+$/, "") + "-compressed.jpg",
      kind: "image",
      before: file.size,
      after: blob.size,
      saved: Math.max(0, Math.round((1 - blob.size / file.size) * 100)),
      preview,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function pickVideoMime() {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

/**
 * Re-encode a video entirely on the device: the file plays back into a capture
 * stream which MediaRecorder writes out at a much lower bitrate. Nothing is
 * uploaded anywhere.
 */
export async function compressVideoFile(
  file: File,
  level: CompressLevel = "extreme",
  onProgress?: (message: string, pct?: number) => void,
): Promise<CompressResult> {
  const mimeType = pickVideoMime();
  if (!mimeType) throw new Error("This browser cannot re-encode video. Try Chrome or Edge.");

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("That video could not be read"));
  });

  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const targetBytes = file.size * TARGET[level];
  const bitrate = duration
    ? Math.max(150_000, Math.round((targetBytes * 8) / duration) - 48_000)
    : 600_000;

  const capture =
    (video as unknown as { captureStream?: () => MediaStream }).captureStream ??
    (video as unknown as { mozCaptureStream?: () => MediaStream }).mozCaptureStream;
  if (!capture) throw new Error("This browser cannot re-encode video. Try Chrome or Edge.");

  await video.play().catch(() => undefined);
  const stream = capture.call(video);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: bitrate,
    audioBitsPerSecond: 48_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };

  const done = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  recorder.start(1000);

  const tick = window.setInterval(() => {
    if (duration)
      onProgress?.(
        "Re-encoding video",
        Math.min(98, Math.round((video.currentTime / duration) * 100)),
      );
  }, 400);

  await new Promise<void>((resolve) => {
    video.onended = () => resolve();
  });
  recorder.stop();
  await done;
  window.clearInterval(tick);
  stream.getTracks().forEach((track) => track.stop());
  URL.revokeObjectURL(url);

  const blob = new Blob(chunks, { type: mimeType.split(";")[0] ?? "video/webm" });
  if (!blob.size) throw new Error("The video could not be re-encoded on this device");
  const ext = mimeType.startsWith("video/mp4") ? "mp4" : "webm";
  return {
    blob,
    name: file.name.replace(/\.[^.]+$/, "") + `-compressed.${ext}`,
    kind: "video",
    before: file.size,
    after: blob.size,
    saved: Math.max(0, Math.round((1 - blob.size / file.size) * 100)),
    preview: URL.createObjectURL(blob),
    note: "Re-encoded on your device — audio and full length kept.",
  };
}

export async function compressPdfFile(
  file: File,
  level: CompressLevel = "extreme",
  onProgress?: (message: string, pct?: number) => void,
): Promise<CompressResult> {
  onProgress?.("Recompressing PDF", 30);
  const map: Record<CompressLevel, "low" | "medium" | "high"> = {
    light: "low",
    balanced: "medium",
    strong: "high",
    extreme: "high",
  };
  const blob = await compressPdf(file, map[level]);
  return {
    blob,
    name: file.name.replace(/\.[^.]+$/, "") + "-compressed.pdf",
    kind: "pdf",
    before: file.size,
    after: blob.size,
    saved: Math.max(0, Math.round((1 - blob.size / file.size) * 100)),
  };
}

/**
 * Anything we cannot re-encode (documents, spreadsheets, code, archives) is
 * still shrunk losslessly by deflating it into a ZIP of its own.
 */
export async function compressOtherFile(
  file: File,
  onProgress?: (message: string, pct?: number) => void,
): Promise<CompressResult> {
  onProgress?.("Packing file", 50);
  const blob = await zipFiles([{ name: file.name, data: file }]);
  return {
    blob,
    name: `${file.name}.zip`,
    kind: "archive",
    before: file.size,
    after: blob.size,
    saved: Math.max(0, Math.round((1 - blob.size / Math.max(1, file.size)) * 100)),
    note: "Packed losslessly — the original opens unchanged.",
  };
}

/** Bundle every compressed result into one ZIP, keeping the folder layout. */
export async function packResults(
  results: CompressResult[],
  onProgress?: (message: string, pct?: number) => void,
) {
  return zipFiles(
    results.map((result) => ({
      name: `${result.folder ? `${result.folder}/` : ""}${result.name}`,
      data: result.blob,
    })),
    onProgress,
  );
}

/** One entry point for the Compress screen. */
export async function compressAny(
  file: File,
  level: CompressLevel = "extreme",
  onProgress?: (message: string, pct?: number) => void,
): Promise<CompressResult> {
  const kind = fileKind(file);
  const result =
    kind === "image"
      ? await compressImageFile(file, level, onProgress)
      : kind === "video"
        ? await compressVideoFile(file, level, onProgress)
        : kind === "pdf"
          ? await compressPdfFile(file, level, onProgress)
          : await compressOtherFile(file, onProgress);

  // Never hand back something bigger than what we were given.
  if (result.after >= file.size) {
    return {
      ...result,
      blob: file,
      name: file.name,
      after: file.size,
      saved: 0,
      note: "Already as small as it gets — the original was kept.",
    };
  }
  return result;
}
