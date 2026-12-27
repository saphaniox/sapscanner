import { DEFAULT_EXPORT_OPTIONS, type ExportOptions } from "@/models/types";
import { docFromImages, pdfBlob } from "./pdf";

/** Lazily loaded pdf.js — it is browser-only and heavy. */
async function pdfjs() {
  const lib = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  lib.GlobalWorkerOptions.workerSrc = worker.default;
  return lib;
}

async function pdfLib() {
  return import("pdf-lib");
}

export type RenderedPage = { image: string; width: number; height: number };

/** Rasterise a PDF into JPEG data URLs. Handles password-protected files. */
export async function pdfToImages(
  file: File | Blob,
  {
    scale = 2,
    quality = 0.92,
    password,
    maxPages,
  }: { scale?: number; quality?: number; password?: string; maxPages?: number } = {},
): Promise<RenderedPage[]> {
  const lib = await pdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await lib.getDocument({ data, password: password || undefined }).promise;
  try {
    const out: RenderedPage[] = [];
    const last = maxPages ? Math.min(doc.numPages, maxPages) : doc.numPages;
    for (let i = 1; i <= last; i++) {
      const page = await doc.getPage(i);
      const initial = page.getViewport({ scale });
      const safeScale =
        scale * Math.min(1, Math.sqrt(16_000_000 / (initial.width * initial.height)));
      const viewport = page.getViewport({ scale: safeScale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport } as never).promise;
      out.push({
        image: canvas.toDataURL("image/jpeg", quality),
        width: canvas.width,
        height: canvas.height,
      });
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

/** Stitch rendered pages into one tall image ("PDF to long image"). */
export async function stitchLongImage(pages: RenderedPage[], gap = 0) {
  if (!pages.length) throw new Error("No pages to combine.");
  const width = Math.max(...pages.map((p) => p.width));
  const height =
    pages.reduce((sum, p) => sum + (p.height * width) / p.width, 0) + gap * (pages.length - 1);
  if (height > 30000 || width * height > 32_000_000)
    throw new Error("Too many pages for one image. Export individual pages instead.");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round(height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let y = 0;
  for (const page of pages) {
    const img = new Image();
    img.src = page.image;
    await img.decode();
    const h = (page.height * width) / page.width;
    ctx.drawImage(img, 0, y, width, h);
    y += h + gap;
  }
  return canvas.toDataURL("image/jpeg", 0.92);
}

export async function imagesToPdf(
  pages: RenderedPage[],
  title: string,
  options: Partial<ExportOptions> = {},
) {
  return pdfBlob(docFromImages(pages, title), { ...DEFAULT_EXPORT_OPTIONS, ...options });
}

export async function mergePdfs(files: File[]) {
  const { PDFDocument } = await pdfLib();
  const merged = await PDFDocument.create();
  for (const file of files) {
    const src = await PDFDocument.load(await file.arrayBuffer(), {});
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  return new Blob([new Uint8Array(await merged.save())], { type: "application/pdf" });
}

export async function pdfPageCount(file: File | Blob) {
  const { PDFDocument } = await pdfLib();
  const doc = await PDFDocument.load(await file.arrayBuffer(), {});
  return doc.getPageCount();
}

/** Keep only the given zero-based page indices, in the order supplied. */
export async function pickPages(file: File | Blob, indices: number[]) {
  const { PDFDocument } = await pdfLib();
  const src = await PDFDocument.load(await file.arrayBuffer(), {});
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    src,
    indices.filter((i) => i >= 0 && i < src.getPageCount()),
  );
  copied.forEach((p) => out.addPage(p));
  return new Blob([new Uint8Array(await out.save())], { type: "application/pdf" });
}

/** Split into two documents at a page boundary (1-based page number). */
export async function splitPdfAt(file: File, at: number) {
  const count = await pdfPageCount(file);
  if (count < 2) throw new Error("Choose a PDF with at least two pages to split.");
  if (!Number.isInteger(at) || at < 1 || at >= count)
    throw new Error(`Split after a page between 1 and ${count - 1}.`);
  const cut = at;
  const first = Array.from({ length: cut }, (_, i) => i);
  const second = Array.from({ length: count - cut }, (_, i) => cut + i);
  return [await pickPages(file, first), await pickPages(file, second)];
}

export async function rotatePdf(file: File | Blob, degrees: number) {
  const { PDFDocument, degrees: deg } = await pdfLib();
  const doc = await PDFDocument.load(await file.arrayBuffer(), {});
  doc
    .getPages()
    .forEach((page) => page.setRotation(deg((page.getRotation().angle + degrees) % 360)));
  return new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
}

/** Recompress by rasterising at a lower scale/quality, then rebuilding the PDF. */
export async function compressPdf(file: File, level: "low" | "medium" | "high" = "medium") {
  const { PDFDocument } = await pdfLib();
  const document = await PDFDocument.load(await file.arrayBuffer());
  const bytes = await document.save({ useObjectStreams: true, addDefaultPage: false });
  const optimized = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
  return optimized.size < file.size ? optimized : file;
}

/** Password-protect a PDF by rebuilding it through the encrypting PDF writer. */
export async function lockPdf(file: File, password: string) {
  const pages = await pdfToImages(file, { scale: 2, quality: 0.9 });
  return imagesToPdf(pages, file.name.replace(/\.pdf$/i, ""), {
    size: "fit",
    margin: 0,
    password,
    searchableText: false,
  });
}

/** Remove a password by decrypting with pdf.js and writing a fresh copy. */
export async function unlockPdf(file: File, password: string) {
  const pages = await pdfToImages(file, { scale: 2, quality: 0.92, password });
  return imagesToPdf(pages, file.name.replace(/\.pdf$/i, ""), {
    size: "fit",
    margin: 0,
    searchableText: false,
  });
}

/** Extract the embedded text layer of a PDF, page by page. */
export async function addPageNumbers(
  file: File | Blob,
  position: "bottom-center" | "bottom-right" = "bottom-center",
) {
  const { PDFDocument, StandardFonts, rgb } = await pdfLib();
  const doc = await PDFDocument.load(await file.arrayBuffer(), {});
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.getPages().forEach((page, i) => {
    const label = `${i + 1} / ${doc.getPageCount()}`;
    const size = 10;
    const width = font.widthOfTextAtSize(label, size);
    const { width: pw } = page.getSize();
    page.drawText(label, {
      x: position === "bottom-right" ? pw - width - 32 : (pw - width) / 2,
      y: 24,
      size,
      font,
      color: rgb(0.35, 0.38, 0.42),
    });
  });
  return new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
}

/** Rebuild a PDF with every page converted to clean greyscale. */
export async function grayscalePdf(file: File) {
  const { grayscaleImage } = await import("./imageTools");
  const pages = await pdfToImages(file, { scale: 1.8, quality: 0.85 });
  const grey: RenderedPage[] = [];
  for (const page of pages) grey.push(await grayscaleImage(page.image));
  return {
    blob: await imagesToPdf(grey, "Greyscale", { size: "fit", margin: 0, searchableText: false }),
    pages: grey,
  };
}

export async function pdfText(file: File, password?: string) {
  const lib = await pdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await lib.getDocument({ data, password: password || undefined }).promise;
  const chunks: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    chunks.push(
      content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
    );
  }
  await (doc as unknown as { destroy: () => Promise<void> }).destroy();
  return chunks;
}
