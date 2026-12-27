import { pdfText, pdfToImages, type RenderedPage } from "./pdfTools";
import { measure } from "./imageTools";
import { fileToDataUrl } from "./imageTools";

export type OpenedDoc = {
  name: string;
  kind: "pdf" | "image" | "text";
  pages: RenderedPage[];
  text?: string;
  /** True when the PDF needed a password to open. */
  encrypted?: boolean;
};

export class PasswordRequired extends Error {
  constructor() {
    super("This PDF is password protected. Enter its password to read it.");
  }
}

const SHARED_CACHE = "sapscanner-shared";
const SHARED_KEY = "/__shared-file";

/** Open any received document (PDF, image or text) for reading inside the app. */
export async function openFile(
  file: File | Blob,
  {
    password,
    onProgress,
  }: { password?: string | undefined; onProgress?: ((m: string) => void) | undefined } = {},
): Promise<OpenedDoc> {
  const name = (file as File).name || "Document";
  const type = file.type || guessType(name);

  if (type === "application/pdf" || /\.pdf$/i.test(name)) {
    onProgress?.("Rendering PDF pages…");
    try {
      const pages = await pdfToImages(file, password ? { scale: 2, password } : { scale: 2 });
      return { name, kind: "pdf", pages, encrypted: Boolean(password) };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/password/i.test(message)) throw new PasswordRequired();
      throw new Error("That PDF could not be opened.");
    }
  }

  if (type.startsWith("image/")) {
    onProgress?.("Loading image…");
    const dataUrl = await fileToDataUrl(file as File);
    const page = await measure(dataUrl);
    return { name, kind: "image", pages: [page] };
  }

  if (type.startsWith("text/") || /\.(txt|md|csv|json|log)$/i.test(name)) {
    const text = await (file as Blob).text();
    return { name, kind: "text", pages: [], text };
  }

  throw new Error("Unsupported file type — open a PDF, image or text document.");
}

/** Pull the searchable text out of an opened PDF. */
export async function extractText(file: File, password?: string) {
  const found = await pdfText(file, password);
  return Array.isArray(found) ? found.join("\n\n") : found;
}

function guessType(name: string) {
  if (/\.pdf$/i.test(name)) return "application/pdf";
  if (/\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(name)) return "image/*";
  if (/\.(txt|md|csv|json|log)$/i.test(name)) return "text/plain";
  return "";
}

/** Files handed to the app by the OS share sheet are parked in a cache by the service worker. */
export async function takeSharedFile(): Promise<File | null> {
  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(SHARED_CACHE);
    const hit = await cache.match(SHARED_KEY);
    if (!hit) return null;
    const blob = await hit.blob();
    const name = hit.headers.get("x-filename") || "Shared document";
    await cache.delete(SHARED_KEY);
    return new File([blob], name, { type: blob.type });
  } catch {
    return null;
  }
}

/** The shared-file service worker is registered by the offline controller. */
export function registerFileHandling() {
  return undefined;
}

/** Chromium file handlers deliver launch files through this queue. */
export function onLaunchFiles(handler: (file: File) => void) {
  const queue = (
    window as unknown as {
      launchQueue?: {
        setConsumer: (
          c: (params: { files: Array<{ getFile: () => Promise<File> }> }) => void,
        ) => void;
      };
    }
  ).launchQueue;
  if (!queue) return;
  queue.setConsumer(async (params) => {
    const handle = params.files?.[0];
    if (!handle) return;
    handler(await handle.getFile());
  });
}
