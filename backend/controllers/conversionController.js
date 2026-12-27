import { sendError, sendSuccess } from "../views/jsonView.js";
let active = 0;
export function conversionCapabilities(_req, res) {
 return sendSuccess(res, { wordToPdf: Boolean(process.env.GOTENBERG_URL), maxBytes: 15 * 1024 * 1024 });
}
export async function wordToPdf(req, res) {
 const base = process.env.GOTENBERG_URL;
 if (!base) return sendError(res, 503, "Document conversion is not configured on this server.");
 const { dataBase64 } = req.body ?? {};
 if (typeof dataBase64 !== "string" || !dataBase64.length || dataBase64.length > 21_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(dataBase64)) return sendError(res, 400, "Choose a valid DOCX file up to 15 MB.");
 const bytes = Buffer.from(dataBase64, "base64");
 if (bytes.length > 15 * 1024 * 1024 || bytes.length < 4 || bytes.readUInt32LE(0) !== 0x04034b50) return sendError(res, 400, "The file is not a valid DOCX archive.");
 if (active >= 2) return sendError(res, 429, "Conversion is busy. Please retry shortly.");
 active++;
 try {
  const form = new FormData();
  form.append("files", new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), "document.docx");
  const response = await fetch(`${base.replace(/\/$/, "")}/forms/libreoffice/convert`, { method: "POST", body: form, signal: AbortSignal.timeout(90000), redirect: "error" });
  if (!response.ok) return sendError(res, 502, "The document could not be converted. Check the file and retry.");
  const chunks=[]; let size=0;
  for await (const chunk of response.body) {
   size += chunk.length;
   if (size > 25 * 1024 * 1024) throw new Error("Output too large");
   chunks.push(chunk);
  }
  const output=Buffer.concat(chunks);
  if (output.subarray(0,5).toString() !== "%PDF-") throw new Error("Invalid PDF output");
  return sendSuccess(res, { dataBase64: output.toString("base64"), mimeType: "application/pdf" });
 } catch { return sendError(res, 502, "Conversion failed or exceeded the time limit. Try a smaller document."); }
 finally { active--; }
}
