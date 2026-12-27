/**
 * A small, dependency-free ZIP writer used to package folder-sized compression
 * jobs. Entries are deflated with the platform CompressionStream, so very large
 * batches stay inside the browser's own memory budget.
 */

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

async function deflate(bytes: Uint8Array) {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes as unknown as BlobPart])
      .stream()
      .pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

export type ZipEntry = { name: string; data: Blob };

/** Build a ZIP archive that keeps the folder structure of the given paths. */
export async function zipFiles(
  entries: ZipEntry[],
  onProgress?: (message: string, pct?: number) => void,
): Promise<Blob> {
  const enc = new TextEncoder();
  const locals: BlobPart[] = [];
  const centrals: BlobPart[] = [];
  let offset = 0;

  for (const [index, entry] of entries.entries()) {
    onProgress?.(`Packing ${entry.name}`, Math.round(((index + 1) / entries.length) * 100));
    const raw = new Uint8Array(await entry.data.arrayBuffer());
    const crc = crc32(raw);
    const packed = await deflate(raw);
    const useDeflate = Boolean(packed && packed.length < raw.length);
    const body = useDeflate ? packed! : raw;
    const name = enc.encode(entry.name.replace(/^\/+/, ""));

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(8, useDeflate ? 8 : 0, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, name.length, true);
    locals.push(
      new Uint8Array(local.buffer) as unknown as BlobPart,
      name as unknown as BlobPart,
      body as unknown as BlobPart,
    );

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(10, useDeflate ? 8 : 0, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, body.length, true);
    central.setUint32(24, raw.length, true);
    central.setUint16(28, name.length, true);
    central.setUint32(42, offset, true);
    centrals.push(
      new Uint8Array(central.buffer) as unknown as BlobPart,
      name as unknown as BlobPart,
    );

    offset += 30 + name.length + body.length;
  }

  const centralSize = centrals.reduce((n, part) => n + (part as Uint8Array).length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...locals, ...centrals, new Uint8Array(end.buffer) as unknown as BlobPart], {
    type: "application/zip",
  });
}
