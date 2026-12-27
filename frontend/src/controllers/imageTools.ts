import { loadImage } from "./imaging";

type Rendered = { image: string; width: number; height: number };

function canvasOf(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! };
}

function out(canvas: HTMLCanvasElement, quality = 0.92): Rendered {
  return {
    image: canvas.toDataURL("image/jpeg", quality),
    width: canvas.width,
    height: canvas.height,
  };
}

export async function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that file"));
    reader.readAsDataURL(file);
  });
}

export async function measure(image: string): Promise<Rendered> {
  const img = await loadImage(image);
  return { image, width: img.naturalWidth, height: img.naturalHeight };
}

/** Lay the front and back of an ID card onto one A4-proportioned page. */
export async function idCardSheet(sides: string[]): Promise<Rendered> {
  const W = 1654;
  const H = 2339;
  const { canvas, ctx } = canvasOf(W, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const margin = 120;
  const slotH = (H - margin * 3) / 2;
  for (let i = 0; i < Math.min(2, sides.length); i++) {
    const img = await loadImage(sides[i]!);
    const slotW = W - margin * 2;
    const scale = Math.min(slotW / img.naturalWidth, slotH / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const y = margin + i * (slotH + margin);
    ctx.drawImage(img, (W - w) / 2, y + (slotH - h) / 2, w, h);
  }
  return out(canvas);
}

/** Passport / ID photo: centre crop to a 35x45mm ratio on a clean background. */
export async function idPhoto(image: string, ratio = 35 / 45): Promise<Rendered> {
  const img = await loadImage(image);
  const targetW = 1050;
  const targetH = Math.round(targetW / ratio);
  const { canvas, ctx } = canvasOf(targetW, targetH);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetW, targetH);
  const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, (targetW - w) / 2, (targetH - h) / 2, w, h);
  return out(canvas);
}

/** Burn a date/time (or any label) into the corner of a photo. */
export async function timestampImage(image: string, label: string): Promise<Rendered> {
  const img = await loadImage(image);
  const { canvas, ctx } = canvasOf(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const size = Math.max(18, Math.round(canvas.width / 28));
  ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = "bottom";
  const text = label || new Date().toLocaleString();
  const pad = size * 0.5;
  const width = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(
    canvas.width - width - pad * 3,
    canvas.height - size - pad * 2.4,
    width + pad * 2,
    size + pad * 1.4,
  );
  ctx.fillStyle = "#ffd166";
  ctx.fillText(text, canvas.width - width - pad * 2, canvas.height - pad * 1.4);
  return out(canvas);
}

/** Diagonal watermark across an image. */
export async function watermarkImage(
  image: string,
  label: string,
  opacity = 0.18,
): Promise<Rendered> {
  const img = await loadImage(image);
  const { canvas, ctx } = canvasOf(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const size = Math.max(24, Math.min(canvas.width, canvas.height) / 8);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = "#111827";
  ctx.font = `700 ${size}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((-32 * Math.PI) / 180);
  ctx.fillText(label || "CONFIDENTIAL", 0, 0);
  return out(canvas);
}

/** Whiteboard / document clean-up: white balance the background and boost ink. */
export async function cleanBackground(image: string, strength = 1): Promise<Rendered> {
  const img = await loadImage(image);
  const { canvas, ctx } = canvasOf(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  let max = 1;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
    if (lum > max) max = lum;
  }
  const gain = (255 / max) * (1 + 0.08 * strength);
  const cut = 235 - strength * 10;
  for (let i = 0; i < px.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const v = Math.min(255, px[i + c]! * gain);
      px[i + c] = v > cut ? 255 : Math.max(0, (v - 20) * 1.12);
    }
  }
  ctx.putImageData(data, 0, 0);
  return out(canvas);
}

/** Erase light marks and stains while keeping strong ink intact. */
export async function eraseMarks(image: string, threshold = 190): Promise<Rendered> {
  const img = await loadImage(image);
  const { canvas, ctx } = canvasOf(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
    if (lum > threshold) {
      px[i] = px[i + 1] = px[i + 2] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return out(canvas);
}

/** Restore a faded photo: auto contrast stretch plus a light sharpen. */
export async function restorePhoto(image: string): Promise<Rendered> {
  return restorePhotoInner(image);
}

/** Convert to neutral grey — the classic photocopier look. */
export async function grayscaleImage(image: string, contrast = 1.06): Promise<Rendered> {
  const img = await loadImage(image);
  const { canvas, ctx } = canvasOf(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
    const v = Math.max(0, Math.min(255, (lum - 128) * contrast + 128));
    px[i] = px[i + 1] = px[i + 2] = v;
  }
  ctx.putImageData(data, 0, 0);
  return out(canvas);
}

/** Shrink a photo for email or upload limits. */
export async function compressImage(
  image: string,
  { maxEdge = 1600, quality = 0.7 }: { maxEdge?: number; quality?: number } = {},
): Promise<Rendered> {
  const img = await loadImage(image);
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const { canvas, ctx } = canvasOf(img.naturalWidth * scale, img.naturalHeight * scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return out(canvas, quality);
}

async function restorePhotoInner(image: string): Promise<Rendered> {
  const img = await loadImage(image);
  const { canvas, ctx } = canvasOf(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  let lo = 255;
  let hi = 0;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
    if (lum < lo) lo = lum;
    if (lum > hi) hi = lum;
  }
  const range = Math.max(1, hi - lo);
  for (let i = 0; i < px.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      px[i + c] = Math.max(0, Math.min(255, ((px[i + c]! - lo) / range) * 255));
    }
  }
  ctx.putImageData(data, 0, 0);
  return out(canvas);
}
