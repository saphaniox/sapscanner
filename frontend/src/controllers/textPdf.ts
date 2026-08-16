import { DEFAULT_EXPORT_OPTIONS, type ExportOptions } from "@/models/types";

const SIZES: Record<string, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
  a5: [419.53, 595.28],
  fit: [595.28, 841.89],
};

/** Typeset plain text into a real, selectable PDF ("Text to PDF"). */
export async function textToPdfBlob(
  text: string,
  title: string,
  options: Partial<ExportOptions> = {},
) {
  const { jsPDF } = await import("jspdf");
  const opts = { ...DEFAULT_EXPORT_OPTIONS, ...options };
  const format = SIZES[opts.size] ?? SIZES["a4"]!;
  const pdf = new jsPDF({
    unit: "pt",
    format,
    compress: true,
    ...(opts.password
      ? { encryption: { userPassword: opts.password, ownerPassword: opts.password } }
      : {}),
  });
  const margin = Math.max(24, opts.margin);
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.text(title, margin, margin + 8);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  const lines = pdf.splitTextToSize(text || " ", pageW - margin * 2) as string[];
  let y = margin + 36;
  lines.forEach((line) => {
    if (y > pageH - margin) {
      pdf.addPage(format);
      y = margin;
    }
    pdf.text(line, margin, y);
    y += 16;
  });
  if (opts.watermark) {
    pdf.saveGraphicsState();
    pdf.setGState(pdf.GState({ opacity: 0.14 }));
    pdf.setFontSize(Math.min(pageW, pageH) / 7);
    pdf.text(opts.watermark, pageW / 2, pageH / 2, { align: "center", angle: 38 });
    pdf.restoreGraphicsState();
  }
  return pdf.output("blob") as Blob;
}
