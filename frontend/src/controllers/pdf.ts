import { DEFAULT_EXPORT_OPTIONS, type ExportOptions, type ScanDoc } from "@/models/types";
import { newId } from "@/models/types";

const SIZES: Record<string, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
  a5: [419.53, 595.28],
};

async function buildPdf(doc: ScanDoc, options: ExportOptions) {
  const { jsPDF } = await import("jspdf");
  const opts = { ...DEFAULT_EXPORT_OPTIONS, ...options };
  const pdf = new jsPDF({
    unit: "pt",
    format: opts.size === "fit" ? [doc.pages[0]!.width, doc.pages[0]!.height] : SIZES[opts.size]!,
    compress: true,
    ...(opts.password
      ? { encryption: { userPassword: opts.password, ownerPassword: opts.password } }
      : {}),
  });

  doc.pages.forEach((page, index) => {
    const landscape =
      opts.orientation === "landscape" ||
      (opts.orientation === "auto" && page.width > page.height);
    const format =
      opts.size === "fit"
        ? ([page.width, page.height] as [number, number])
        : (SIZES[opts.size] as [number, number]);
    if (index > 0) {
      pdf.addPage(format, opts.size === "fit" ? "portrait" : landscape ? "landscape" : "portrait");
    } else if (opts.size !== "fit" && landscape) {
      // jsPDF cannot re-orient page 1 in place, so reset it.
      pdf.deletePage(1);
      pdf.addPage(format, "landscape");
    }

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = opts.size === "fit" ? 0 : opts.margin;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2;
    const scale = Math.min(availW / page.width, availH / page.height);
    const w = page.width * scale;
    const h = page.height * scale;
    pdf.addImage(page.image, "JPEG", (pageW - w) / 2, (pageH - h) / 2, w, h, undefined, "FAST");

    if (opts.searchableText && page.ocrText) {
      // Invisible text layer keeps the PDF searchable and selectable.
      pdf.setFontSize(9);
      pdf.text(page.ocrText, margin + 2, margin + 10, {
        renderingMode: "invisible",
        maxWidth: Math.max(40, availW),
      });
    }

    if (opts.watermark) {
      pdf.saveGraphicsState();
      pdf.setGState(pdf.GState({ opacity: 0.14 }));
      pdf.setTextColor(20, 20, 20);
      pdf.setFontSize(Math.min(pageW, pageH) / 7);
      pdf.text(opts.watermark, pageW / 2, pageH / 2, { align: "center", angle: 38 });
      pdf.restoreGraphicsState();
    }

    if (opts.pageNumbers) {
      pdf.setTextColor(110, 110, 110);
      pdf.setFontSize(9);
      pdf.text(`${index + 1} / ${doc.pages.length}`, pageW / 2, pageH - 14, { align: "center" });
      pdf.setTextColor(0, 0, 0);
    }
  });

  return pdf;
}

export async function exportPdf(doc: ScanDoc, options: ExportOptions = DEFAULT_EXPORT_OPTIONS) {
  const pdf = await buildPdf(doc, options);
  pdf.save(`${sanitise(doc.title)}.pdf`);
}

/** A throwaway document wrapper so any image list can go through the PDF engine. */
export function docFromImages(
  images: Array<{ image: string; width: number; height: number }>,
  title: string,
): ScanDoc {
  const now = Date.now();
  return {
    id: newId(),
    title,
    folder: "All scans",
    createdAt: now,
    updatedAt: now,
    pages: images.map((img) => ({
      id: newId(),
      image: img.image,
      original: img.image,
      width: img.width,
      height: img.height,
      filter: "original",
      rotation: 0,
      corners: null,
    })),
  };
}

export async function pdfBlob(doc: ScanDoc, options: ExportOptions = DEFAULT_EXPORT_OPTIONS) {
  const pdf = await buildPdf(doc, options);
  return pdf.output("blob") as Blob;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Print any PDF blob through the browser print dialog. */
export function printBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  frame.src = url;
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  };
  document.body.appendChild(frame);
}

/** Share the PDF through the native share sheet, falling back to download. */
export async function sharePdf(doc: ScanDoc, options: ExportOptions = DEFAULT_EXPORT_OPTIONS) {
  const pdf = await buildPdf(doc, options);
  const blob = pdf.output("blob");
  const file = new File([blob], `${sanitise(doc.title)}.pdf`, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: doc.title });
    return true;
  }
  pdf.save(`${sanitise(doc.title)}.pdf`);
  return false;
}

export function downloadJson(data: unknown, name: string) {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${sanitise(name)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadImage(dataUrl: string, name: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `${sanitise(name)}.jpg`;
  link.click();
}

export function downloadText(text: string, name: string) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${sanitise(name)}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function sanitise(name: string) {
  return name.replace(/[^\w\-. ]+/g, "").trim() || "sapscanner-document";
}