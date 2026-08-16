/**
 * Word <-> PDF conversion done entirely in the browser.
 *
 * A .docx is just a ZIP of XML parts, so we write one by hand (stored, no
 * compression) and read one back with the platform's DecompressionStream.
 */
import { pdfText } from "./pdfTools";
import { textToPdfBlob } from "./textPdf";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

type ZipEntry = { name: string; data: Uint8Array };

/** Minimal store-only ZIP writer — enough for a valid .docx. */
function zip(entries: ZipEntry[]) {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = enc.encode(entry.name);
    const crc = crc32(entry.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(8, 0, true); // stored
    local.setUint32(14, crc, true);
    local.setUint32(18, entry.data.length, true);
    local.setUint32(22, entry.data.length, true);
    local.setUint16(26, name.length, true);
    const localBytes = new Uint8Array(30 + name.length + entry.data.length);
    localBytes.set(new Uint8Array(local.buffer), 0);
    localBytes.set(name, 30);
    localBytes.set(entry.data, 30 + name.length);
    locals.push(localBytes);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(10, 0, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, entry.data.length, true);
    central.setUint32(24, entry.data.length, true);
    central.setUint16(28, name.length, true);
    central.setUint32(42, offset, true);
    const centralBytes = new Uint8Array(46 + name.length);
    centralBytes.set(new Uint8Array(central.buffer), 0);
    centralBytes.set(name, 46);
    centrals.push(centralBytes);

    offset += localBytes.length;
  }

  const centralSize = centrals.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  const parts: BlobPart[] = [...locals, ...centrals, new Uint8Array(end.buffer)].map(
    (part) => part as unknown as BlobPart,
  );
  return new Blob(parts, {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

async function inflateRaw(bytes: Uint8Array) {
  const stream = new Blob([bytes as unknown as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Read the named entry out of a ZIP (stored or deflated). */
async function unzipEntry(buffer: ArrayBuffer, wanted: string) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const dec = new TextDecoder();
  for (let i = buffer.byteLength - 22; i >= 0; i--) {
    if (view.getUint32(i, true) !== 0x06054b50) continue;
    let ptr = view.getUint32(i + 16, true);
    const count = view.getUint16(i + 10, true);
    for (let n = 0; n < count; n++) {
      const method = view.getUint16(ptr + 10, true);
      const size = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);
      const name = dec.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      if (name === wanted) {
        const localNameLen = view.getUint16(localOffset + 26, true);
        const localExtraLen = view.getUint16(localOffset + 28, true);
        const start = localOffset + 30 + localNameLen + localExtraLen;
        const raw = bytes.subarray(start, start + size);
        return method === 0 ? raw : await inflateRaw(raw);
      }
      ptr += 46 + nameLen + extraLen + commentLen;
    }
  }
  return null;
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Build a real .docx from paragraphs of text. */
export function docxFromText(title: string, paragraphs: string[]) {
  const enc = new TextEncoder();
  const body = [title, ...paragraphs]
    .filter((p) => p !== undefined)
    .map((text, index) =>
      index === 0
        ? `<w:p><w:pPr><w:jc w:val="left"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`
        : `<w:p><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`,
    )
    .join("");

  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

  return zip([
    { name: "[Content_Types].xml", data: enc.encode(contentTypes) },
    { name: "_rels/.rels", data: enc.encode(rels) },
    { name: "word/document.xml", data: enc.encode(document) },
  ]);
}

/** Pull the plain text out of a .docx, paragraph by paragraph. */
export async function textFromDocx(file: File) {
  const xml = await unzipEntry(await file.arrayBuffer(), "word/document.xml");
  if (!xml) throw new Error("That does not look like a Word .docx file");
  const source = new TextDecoder().decode(xml);
  return source
    .split(/<\/w:p>/)
    .map((chunk) =>
      (chunk.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) ?? [])
        .map((t) => t.replace(/<[^>]+>/g, ""))
        .join("")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .trim(),
    )
    .filter((line, i, all) => line.length > 0 || (i > 0 && all[i - 1]!.length > 0));
}

/** PDF -> Word: takes the text layer (or supplied OCR text) into a .docx. */
export async function pdfToDocx(file: File, fallbackText?: string) {
  const pages = await pdfText(file);
  const joined = pages.join("\n\n").trim() || (fallbackText ?? "").trim();
  if (!joined) throw new Error("This PDF has no text layer — run Extract Text (OCR) first.");
  const title = file.name.replace(/\.pdf$/i, "");
  const paragraphs = joined.split(/\n{1,}/).map((p) => p.trim()).filter(Boolean);
  return { blob: docxFromText(title, paragraphs), text: joined, title };
}

/** Word -> PDF: reads the document text and typesets a selectable PDF. */
export async function docxToPdf(file: File) {
  const paragraphs = await textFromDocx(file);
  const title = file.name.replace(/\.docx?$/i, "");
  const text = paragraphs.join("\n\n");
  if (!text.trim()) throw new Error("That Word document appears to be empty");
  return { blob: await textToPdfBlob(text, title), text, title };
}