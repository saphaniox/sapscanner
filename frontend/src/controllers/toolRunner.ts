import { convertWordOnServer } from "./conversion";
import { findTool } from "@/models/tools";
import { recognise } from "./ocr";
import {
  downloadBlob,
  downloadImage,
  downloadText,
  pdfBlob,
  docFromImages,
  printBlob,
} from "./pdf";
import {
  compressPdf,
  imagesToPdf,
  lockPdf,
  mergePdfs,
  pdfPageCount,
  pdfText,
  pdfToImages,
  pickPages,
  rotatePdf,
  splitPdfAt,
  stitchLongImage,
  unlockPdf,
  type RenderedPage,
} from "./pdfTools";
import { addPageNumbers, grayscalePdf } from "./pdfTools";
import {
  cleanBackground,
  compressImage,
  eraseMarks,
  fileToDataUrl,
  idCardSheet,
  idPhoto,
  measure,
  restorePhoto,
  timestampImage,
  watermarkImage,
} from "./imageTools";
import { createDoc, createFolder, saveDoc } from "@/models/document";
import { docxToPdf, pdfToDocx, textFromDocx } from "./office";
import { zipFiles } from "./zip";
import { loadImage } from "./imaging";
import type { PdfPageSize } from "@/models/types";

export type ToolRunContext = {
  files: File[];
  values: Record<string, string>;
  onProgress?: (message: string, pct?: number) => void;
};

export type ToolOutcome = {
  /** Human readable summary shown after the run. */
  message: string;
  images?: RenderedPage[];
  text?: string;
  blob?: Blob;
  filename?: string;
  /** Document id created in the library, if any. */
  docId?: string;
};

const baseName = (file?: File) =>
  (file?.name ?? "sapscanner-document").replace(/\.[^.]+$/, "") || "sapscanner-document";

/** Parse "1-3, 7" into zero-based indices. */
export function parseRanges(input: string, max: number) {
  if (!Number.isInteger(max) || max < 1) throw new Error("This document has no pages.");
  const out: number[] = [];
  for (const part of input.split(/[,\s]+/).filter(Boolean)) {
    if (!/^\d+(-\d+)?$/.test(part)) throw new Error("Use page numbers or ranges, such as 1-3, 5.");
    const [first, last = first] = part.split("-").map(Number);
    if (
      !Number.isSafeInteger(first) ||
      !Number.isSafeInteger(last) ||
      first! < 1 ||
      last! < 1 ||
      first! > max ||
      last! > max
    )
      throw new Error(`Page numbers must be between 1 and ${max}.`);
    for (let page = Math.min(first!, last!); page <= Math.max(first!, last!); page++)
      out.push(page - 1);
    if (out.length > 10000) throw new Error("Select fewer pages in one operation.");
  }
  if (!out.length) throw new Error("Enter the pages you want to use.");
  return out;
}

async function readImages(files: File[], onProgress?: ToolRunContext["onProgress"]) {
  const pages: RenderedPage[] = [];
  for (const [i, file] of files.entries()) {
    onProgress?.(`Reading ${file.name}`, Math.round(((i + 1) / files.length) * 100));
    pages.push(await measure(await fileToDataUrl(file)));
  }
  return pages;
}

async function saveImagesAsDoc(pages: RenderedPage[], title: string, source: "import" | "convert") {
  const doc = createDoc(
    pages.map((p) => ({
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      image: p.image,
      original: p.image,
      width: p.width,
      height: p.height,
      filter: "original" as const,
      rotation: 0,
      corners: null,
    })),
    title,
  );
  const saved = await saveDoc({ ...doc, source });
  return saved.id;
}

/** Every tool's business logic lives here, keyed by the catalog id. */
export const TOOL_HANDLERS: Record<string, (ctx: ToolRunContext) => Promise<ToolOutcome>> = {
  "pdf-to-word": async ({ files, onProgress }) => {
    onProgress?.("Reading the PDF text", 40);
    const { blob, text, title } = await pdfToDocx(files[0]!);
    return {
      message: "Word document ready to download.",
      blob,
      filename: `${title}.docx`,
      text,
    };
  },
  "word-to-pdf": async ({ files, onProgress }) => {
    onProgress?.("Reading the Word document", 40);
    const blob = await convertWordOnServer(files[0]!);
    const title = baseName(files[0]);
    const text = "";
    return {
      message: "PDF created from your Word document.",
      blob,
      filename: `${title}.pdf`,
      text,
    };
  },

  "docx-to-text": async ({ files }) => {
    const paragraphs = await textFromDocx(files[0]!);
    return {
      message: "Text pulled out of the Word document.",
      text: paragraphs.join("\n\n"),
      filename: `${baseName(files[0])}.txt`,
    };
  },

  "image-convert": async ({ files, values, onProgress }) => {
    const type = values["format"] ?? "image/jpeg";
    const quality = Number(values["quality"] ?? 0.85);
    const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    const pages: RenderedPage[] = [];
    for (const [i, file] of files.entries()) {
      onProgress?.(`Converting ${file.name}`, Math.round(((i + 1) / files.length) * 100));
      const img = await loadImage(await fileToDataUrl(file));
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      if (type !== "image/png") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      pages.push({
        image: canvas.toDataURL(type, quality),
        width: canvas.width,
        height: canvas.height,
      });
    }
    for (const [i, page] of pages.entries())
      await downloadImage(page.image, `${baseName(files[i])}.${ext}`);
    return {
      message: `${pages.length} image${pages.length === 1 ? "" : "s"} converted to ${ext.toUpperCase()} and saved.`,
      images: pages,
    };
  },

  "pdf-to-excel": async ({ files, onProgress }) => {
    onProgress?.("Reading the PDF", 40);
    const chunks = await pdfText(files[0]!);
    const rows = chunks
      .flatMap((page) => page.split(/\n+/))
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) =>
        line
          .split(/\s{2,}|\t|\s\|\s/)
          .map((cell) => `"${cell.replace(/"/g, '""').trim()}"`)
          .join(","),
      );
    if (!rows.length) throw new Error("This PDF has no text layer — run Extract Text (OCR) first.");
    const csv = rows.join("\r\n");
    return {
      message: `${rows.length} row${rows.length === 1 ? "" : "s"} ready for Excel.`,
      blob: new Blob([`\ufeff${csv}`], { type: "text/csv" }),
      filename: `${baseName(files[0])}.csv`,
      text: csv.slice(0, 4000),
    };
  },

  "files-to-zip": async ({ files, onProgress }) => {
    const blob = await zipFiles(
      files.map((file) => ({ name: file.name, data: file })),
      onProgress,
    );
    const before = files.reduce((n, f) => n + f.size, 0);
    const saved = Math.max(0, Math.round((1 - blob.size / Math.max(1, before)) * 100));
    return {
      message: `${files.length} file${files.length === 1 ? "" : "s"} zipped — about ${saved}% smaller.`,
      blob,
      filename: "sapscanner-files.zip",
    };
  },

  "id-cards": async ({ files, onProgress }) => {
    const pages = await readImages(files.slice(0, 2), onProgress);
    const sheet = await idCardSheet(pages.map((p) => p.image));
    const blob = await imagesToPdf([sheet], "ID card", { size: "a4", margin: 0 });
    return {
      message: "Both sides placed on one A4 page.",
      images: [sheet],
      blob,
      filename: "id-card.pdf",
    };
  },

  "extract-text": async ({ files, values, onProgress }) => {
    const image = await fileToDataUrl(files[0]!);
    const text = await recognise(
      image,
      (pct) => onProgress?.("Reading text", pct),
      values["language"] ?? "eng",
    );
    return {
      message: text ? "Text recognised." : "No readable text found.",
      text,
      filename: `${baseName(files[0])}.txt`,
    };
  },

  "id-photo": async ({ files, values }) => {
    const ratios: Record<string, number> = { "35x45": 35 / 45, "50x50": 1, "51x51": 1 };
    const photo = await idPhoto(
      await fileToDataUrl(files[0]!),
      ratios[values["ratio"] ?? "35x45"] ?? 35 / 45,
    );
    return { message: "ID photo ready.", images: [photo] };
  },

  whiteboard: async ({ files, values }) => {
    const cleaned = await cleanBackground(
      await fileToDataUrl(files[0]!),
      Number(values["strength"] ?? 1),
    );
    return { message: "Whiteboard cleaned up.", images: [cleaned] };
  },

  timestamp: async ({ files, values }) => {
    const stamped = await timestampImage(await fileToDataUrl(files[0]!), values["label"] ?? "");
    return { message: "Timestamp burned in.", images: [stamped] };
  },

  "scan-code": async ({ files }) => {
    const { decodeCode } = await import("./codes");
    const value = await decodeCode(await fileToDataUrl(files[0]!));
    return value
      ? { message: "Code decoded.", text: value, filename: "scanned-code.txt" }
      : { message: "No QR code or barcode found in that image." };
  },

  "image-to-pdf": async ({ files, values, onProgress }) => {
    const pages = await readImages(files, onProgress);
    const blob = await imagesToPdf(pages, "Images", {
      size: (values["size"] as PdfPageSize) ?? "a4",
      searchableText: false,
    });
    return {
      message: `${pages.length} image${pages.length === 1 ? "" : "s"} converted.`,
      blob,
      filename: "images.pdf",
      images: pages,
    };
  },

  "pdf-to-image": async ({ files, onProgress }) => {
    onProgress?.("Rendering pages");
    const pages = await pdfToImages(files[0]!);
    return {
      message: `${pages.length} page${pages.length === 1 ? "" : "s"} rendered.`,
      images: pages,
    };
  },

  "pdf-to-long-image": async ({ files, onProgress }) => {
    onProgress?.("Rendering pages");
    const pages = await pdfToImages(files[0]!, { scale: 1.6 });
    const long = await stitchLongImage(pages);
    const merged = await measure(long);
    return { message: "All pages stitched into one image.", images: [merged] };
  },

  "text-to-pdf": async ({ values }) => {
    const { textToPdfBlob } = await import("./textPdf");
    const title = values["title"]?.trim() || "Untitled note";
    const blob = await textToPdfBlob(values["body"] ?? "", title);
    return { message: "PDF created from your text.", blob, filename: `${title}.pdf` };
  },

  "pdf-to-text": async ({ files, onProgress }) => {
    onProgress?.("Extracting text");
    const chunks = await pdfText(files[0]!);
    const text = chunks.map((c, i) => `--- Page ${i + 1} ---\n${c}`).join("\n\n");
    const empty = chunks.every((c) => !c);
    return {
      message: empty
        ? "This PDF has no text layer — try Extract Text with OCR instead."
        : "Text extracted.",
      text,
      filename: `${baseName(files[0])}.txt`,
    };
  },

  watermark: async ({ files, values }) => {
    const marked = await watermarkImage(
      await fileToDataUrl(files[0]!),
      values["label"] ?? "CONFIDENTIAL",
    );
    return { message: "Watermark applied.", images: [marked] };
  },

  "erase-marks": async ({ files, values }) => {
    const cleaned = await eraseMarks(
      await fileToDataUrl(files[0]!),
      Number(values["threshold"] ?? 190),
    );
    return { message: "Marks erased.", images: [cleaned] };
  },

  "restore-photo": async ({ files }) => {
    const fixed = await restorePhoto(await fileToDataUrl(files[0]!));
    return { message: "Photo restored.", images: [fixed] };
  },

  "import-files": async ({ files, onProgress }) => {
    onProgress?.("Rendering PDF pages");
    const pages = await pdfToImages(files[0]!, { scale: 1.8 });
    const docId = await saveImagesAsDoc(pages, baseName(files[0]), "import");
    return {
      message: `${pages.length} page${pages.length === 1 ? "" : "s"} imported into your library.`,
      images: pages,
      docId,
    };
  },

  "import-images": async ({ files, onProgress }) => {
    const pages = await readImages(files, onProgress);
    const docId = await saveImagesAsDoc(
      pages,
      `Imported ${new Date().toLocaleDateString()}`,
      "import",
    );
    return {
      message: `${pages.length} image${pages.length === 1 ? "" : "s"} added to your library.`,
      images: pages,
      docId,
    };
  },

  "create-folder": async ({ values }) => {
    const name = await createFolder(values["name"] ?? "");
    return { message: `Folder “${name}” created.` };
  },

  print: async ({ files }) => {
    printBlob(files[0]!);
    return { message: "Print dialog opened." };
  },

  "merge-pdf": async ({ files, onProgress }) => {
    onProgress?.("Merging files");
    const blob = await mergePdfs(files);
    return { message: `${files.length} PDFs merged.`, blob, filename: "merged.pdf" };
  },

  "split-pdf": async ({ files, values }) => {
    const [first, second] = await splitPdfAt(files[0]!, Number(values["at"] ?? 1));
    const name = baseName(files[0]);
    await downloadBlob(first!, `${name}-part-1.pdf`);
    await downloadBlob(second!, `${name}-part-2.pdf`);
    return { message: "Split into two PDFs — both downloaded." };
  },

  "extract-pages": async ({ files, values }) => {
    const count = await pdfPageCount(files[0]!);
    const indices = parseRanges(values["pages"] ?? "", count);
    if (!indices.length) throw new Error(`Enter pages between 1 and ${count}`);
    const blob = await pickPages(files[0]!, indices);
    return {
      message: `${indices.length} page${indices.length === 1 ? "" : "s"} extracted.`,
      blob,
      filename: `${baseName(files[0])}-pages.pdf`,
    };
  },

  "reorder-pages": async ({ files, values }) => {
    const count = await pdfPageCount(files[0]!);
    const order = parseRanges(values["order"] ?? "", count);
    if (order.length !== count) throw new Error(`List all ${count} pages in the new order`);
    const blob = await pickPages(files[0]!, order);
    return { message: "Pages reordered.", blob, filename: `${baseName(files[0])}-reordered.pdf` };
  },

  "rotate-pdf": async ({ files, values }) => {
    const blob = await rotatePdf(files[0]!, Number(values["degrees"] ?? 90));
    return { message: "Pages rotated.", blob, filename: `${baseName(files[0])}-rotated.pdf` };
  },

  "compress-pdf": async ({ files, values, onProgress }) => {
    onProgress?.("Recompressing");
    const blob = await compressPdf(
      files[0]!,
      (values["level"] as "low" | "medium" | "high") ?? "medium",
    );
    const saved = Math.max(0, Math.round((1 - blob.size / files[0]!.size) * 100));
    return {
      message:
        saved > 0
          ? `Reduced by ${saved}% while preserving text and graphics.`
          : "This PDF is already compact. Original quality preserved.",
      blob,
      filename: `${baseName(files[0])}-compressed.pdf`,
    };
  },

  "lock-pdf": async ({ files, values, onProgress }) => {
    if (!values["password"]) throw new Error("Choose a password first");
    onProgress?.("Encrypting");
    const blob = await lockPdf(files[0]!, values["password"]);
    return {
      message: "PDF locked with your password.",
      blob,
      filename: `${baseName(files[0])}-locked.pdf`,
    };
  },

  "unlock-pdf": async ({ files, values, onProgress }) => {
    if (!values["password"]) throw new Error("Enter the current password");
    onProgress?.("Decrypting");
    const blob = await unlockPdf(files[0]!, values["password"]);
    return { message: "Password removed.", blob, filename: `${baseName(files[0])}-unlocked.pdf` };
  },

  "page-numbers": async ({ files, values }) => {
    const blob = await addPageNumbers(
      files[0]!,
      (values["position"] as "bottom-center" | "bottom-right") ?? "bottom-center",
    );
    return { message: "Page numbers added.", blob, filename: `${baseName(files[0])}-numbered.pdf` };
  },

  "grayscale-pdf": async ({ files, onProgress }) => {
    onProgress?.("Converting pages");
    const { blob, pages } = await grayscalePdf(files[0]!);
    return {
      message: `${pages.length} page${pages.length === 1 ? "" : "s"} converted to greyscale.`,
      blob,
      images: pages,
      filename: `${baseName(files[0])}-greyscale.pdf`,
    };
  },

  "compress-image": async ({ files, values }) => {
    const source = files[0]!;
    const shrunk = await compressImage(await fileToDataUrl(source), {
      maxEdge: Number(values["level"] ?? 1600),
      quality: Number(values["level"] ?? 1600) >= 2200 ? 0.85 : 0.7,
    });
    const bytes = Math.round((shrunk.image.length * 3) / 4);
    const saved = Math.max(0, Math.round((1 - bytes / source.size) * 100));
    return {
      message:
        saved > 0
          ? `Reduced by ${saved}% while preserving text and graphics.`
          : "This PDF is already compact. Original quality preserved.",
      images: [shrunk],
    };
  },
};

export async function runTool(id: string, ctx: ToolRunContext) {
  const handler = TOOL_HANDLERS[id];
  if (!handler) throw new Error("That tool is not available yet");
  const tool = findTool(id);
  if (!tool) throw new Error("Unknown tool");
  if (["pdf", "pdfs", "image", "images", "docx", "files"].includes(tool.input) && !ctx.files.length)
    throw new Error("Choose a file before running this tool.");
  if (ctx.files.some((file) => !file.size)) throw new Error("Empty files cannot be processed.");
  if (id === "id-cards" && ctx.files.length !== 2) throw new Error("Choose front and back images.");
  if (id === "merge-pdf" && ctx.files.length < 2) throw new Error("Choose at least two PDFs.");
  if (id === "text-to-pdf" && !ctx.values["body"]?.trim())
    throw new Error("Enter text to create a PDF.");
  return handler(ctx);
}

/** Save any produced images into the library as a new document. */
export async function outcomeToLibrary(outcome: ToolOutcome, title: string) {
  if (!outcome.images?.length) throw new Error("Nothing to save");
  return saveImagesAsDoc(outcome.images, title, "convert");
}

export async function outcomeToPdf(outcome: ToolOutcome, title: string) {
  if (outcome.blob) return outcome.blob;
  if (outcome.images?.length)
    return pdfBlob(docFromImages(outcome.images, title), {
      ...{
        size: "fit" as PdfPageSize,
        orientation: "auto" as const,
        margin: 0,
        quality: 0.9,
        pageNumbers: false,
        watermark: "",
        password: "",
        searchableText: false,
      },
    });
  if (outcome.text) {
    const { textToPdfBlob } = await import("./textPdf");
    return textToPdfBlob(outcome.text, title);
  }
  throw new Error("Nothing to export");
}

export { downloadBlob, downloadImage, downloadText, printBlob };
