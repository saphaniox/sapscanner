import type { Adjustments, Annotation, FilterId, ScanPage } from "@/models/types";

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return { canvas, ctx };
}

/** Solve the 8-parameter homography mapping dst rect -> src quad. */
function homography(
  src: Array<{ x: number; y: number }>,
  dst: Array<{ x: number; y: number }>,
) {
  const a: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const s = src[i]!;
    const d = dst[i]!;
    a.push([d.x, d.y, 1, 0, 0, 0, -d.x * s.x, -d.y * s.x]);
    b.push(s.x);
    a.push([0, 0, 0, d.x, d.y, 1, -d.x * s.y, -d.y * s.y]);
    b.push(s.y);
  }
  // Gaussian elimination on the 8x8 system.
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let r = col + 1; r < 8; r++) {
      if (Math.abs(m[r]![col]!) > Math.abs(m[pivot]![col]!)) pivot = r;
    }
    const tmp = m[col]!;
    m[col] = m[pivot]!;
    m[pivot] = tmp;
    const pv = m[col]![col]!;
    if (Math.abs(pv) < 1e-10) continue;
    for (let c = col; c <= 8; c++) m[col]![c]! /= pv;
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const factor = m[r]![col]!;
      if (!factor) continue;
      for (let c = col; c <= 8; c++) m[r]![c]! -= factor * m[col]![c]!;
    }
  }
  const h = m.map((row) => row[8]!);
  return h;
}

/** Warp a quad of the source image into an upright rectangle. */
export function warpPerspective(
  source: HTMLImageElement | HTMLCanvasElement,
  corners: Array<{ x: number; y: number }>,
  sourceWidth: number,
  sourceHeight: number,
) {
  const pts = corners.map((c) => ({ x: c.x * sourceWidth, y: c.y * sourceHeight }));
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const outW = Math.round(Math.max(dist(pts[0]!, pts[1]!), dist(pts[3]!, pts[2]!)));
  const outH = Math.round(Math.max(dist(pts[0]!, pts[3]!), dist(pts[1]!, pts[2]!)));

  const src = makeCanvas(sourceWidth, sourceHeight);
  src.ctx.drawImage(source, 0, 0, sourceWidth, sourceHeight);
  const srcData = src.ctx.getImageData(0, 0, sourceWidth, sourceHeight);

  const out = makeCanvas(outW, outH);
  const outData = out.ctx.createImageData(out.canvas.width, out.canvas.height);
  const h = homography(pts, [
    { x: 0, y: 0 },
    { x: outW, y: 0 },
    { x: outW, y: outH },
    { x: 0, y: outH },
  ]);

  for (let y = 0; y < out.canvas.height; y++) {
    for (let x = 0; x < out.canvas.width; x++) {
      const denom = h[6]! * x + h[7]! * y + 1;
      const sx = Math.round((h[0]! * x + h[1]! * y + h[2]!) / denom);
      const sy = Math.round((h[3]! * x + h[4]! * y + h[5]!) / denom);
      const di = (y * out.canvas.width + x) * 4;
      if (sx < 0 || sy < 0 || sx >= sourceWidth || sy >= sourceHeight) {
        outData.data[di + 3] = 255;
        continue;
      }
      const si = (sy * sourceWidth + sx) * 4;
      outData.data[di] = srcData.data[si]!;
      outData.data[di + 1] = srcData.data[si + 1]!;
      outData.data[di + 2] = srcData.data[si + 2]!;
      outData.data[di + 3] = 255;
    }
  }
  out.ctx.putImageData(outData, 0, 0);
  return out.canvas;
}

function applyFilterToCanvas(canvas: HTMLCanvasElement, filter: FilterId) {
  if (filter === "original") return canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;

  if (filter === "bw" || filter === "ink") {
    // Adaptive-ish threshold using the global mean of a luminance histogram.
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) {
      sum += 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
    }
    const mean = sum / (px.length / 4);
    const threshold = filter === "ink" ? mean * 0.82 : mean * 0.94;
    for (let i = 0; i < px.length; i += 4) {
      const lum = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
      const v = lum < threshold ? (filter === "ink" ? 20 : 0) : 255;
      px[i] = px[i + 1] = px[i + 2] = v;
    }
  } else {
    for (let i = 0; i < px.length; i += 4) {
      let r = px[i]!;
      let g = px[i + 1]!;
      let b = px[i + 2]!;
      if (filter === "grayscale") {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = g = b = lum;
      }
      if (filter === "enhance" || filter === "grayscale") {
        const contrast = filter === "enhance" ? 1.35 : 1.2;
        const brightness = filter === "enhance" ? 14 : 8;
        r = (r - 128) * contrast + 128 + brightness;
        g = (g - 128) * contrast + 128 + brightness;
        b = (b - 128) * contrast + 128 + brightness;
      }
      px[i] = Math.min(255, Math.max(0, r));
      px[i + 1] = Math.min(255, Math.max(0, g));
      px[i + 2] = Math.min(255, Math.max(0, b));
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

function rotateCanvas(canvas: HTMLCanvasElement, rotation: number) {
  const deg = ((rotation % 360) + 360) % 360;
  if (deg === 0) return canvas;
  const swap = deg === 90 || deg === 270;
  const { canvas: out, ctx } = makeCanvas(
    swap ? canvas.height : canvas.width,
    swap ? canvas.width : canvas.height,
  );
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
  return out;
}

function applyAdjustments(canvas: HTMLCanvasElement, adjust?: Adjustments) {
  if (!adjust) return canvas;
  const { brightness, contrast, sharpen } = adjust;
  if (!brightness && !contrast && !sharpen) return canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;

  if (brightness || contrast) {
    const c = 1 + contrast / 100;
    const b = (brightness / 100) * 90;
    for (let i = 0; i < px.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        const v = (px[i + k]! - 128) * c + 128 + b;
        px[i + k] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
    }
  }

  if (sharpen) {
    const amount = sharpen / 100;
    const w = canvas.width;
    const h = canvas.height;
    const src = new Uint8ClampedArray(px);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) {
          const centre = src[i + k]!;
          const neighbours =
            src[i - 4 + k]! + src[i + 4 + k]! + src[i - w * 4 + k]! + src[i + w * 4 + k]!;
          const laplace = centre * 4 - neighbours;
          const v = centre + amount * laplace * 0.25;
          px[i + k] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
      }
    }
  }

  ctx.putImageData(data, 0, 0);
  return canvas;
}

async function drawAnnotations(canvas: HTMLCanvasElement, annotations?: Annotation[]) {
  if (!annotations?.length) return canvas;
  const ctx = canvas.getContext("2d")!;
  for (const a of annotations) {
    if (a.type === "text") {
      const fontPx = Math.max(10, a.size * canvas.height);
      ctx.font = `600 ${fontPx}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = a.color;
      ctx.textBaseline = "top";
      a.value.split("\n").forEach((line, i) => {
        ctx.fillText(line, a.x * canvas.width, a.y * canvas.height + i * fontPx * 1.25);
      });
    } else {
      const img = await loadImage(a.value);
      ctx.drawImage(
        img,
        a.x * canvas.width,
        a.y * canvas.height,
        a.w * canvas.width,
        a.h * canvas.height,
      );
    }
  }
  return canvas;
}

/** Re-render a page from its original capture using its crop, rotation and filter. */
export async function renderPage(page: ScanPage): Promise<ScanPage> {
  const img = await loadImage(page.original);
  let canvas: HTMLCanvasElement;
  if (page.corners) {
    canvas = warpPerspective(img, page.corners, img.naturalWidth, img.naturalHeight);
  } else {
    const made = makeCanvas(img.naturalWidth, img.naturalHeight);
    made.ctx.drawImage(img, 0, 0);
    canvas = made.canvas;
  }
  canvas = rotateCanvas(canvas, page.rotation);
  canvas = applyFilterToCanvas(canvas, page.filter);
  canvas = applyAdjustments(canvas, page.adjust);
  canvas = await drawAnnotations(canvas, page.annotations);
  return {
    ...page,
    image: canvas.toDataURL("image/jpeg", 0.92),
    width: canvas.width,
    height: canvas.height,
  };
}

/** Downscale huge captures so IndexedDB stays fast. */
export async function normaliseCapture(src: string, maxEdge = 2200) {
  const img = await loadImage(src);
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const { canvas, ctx } = makeCanvas(img.naturalWidth * scale, img.naturalHeight * scale);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.94),
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Lightweight document-edge detection: looks for the strongest content bounds
 * in a downscaled gradient map and returns normalised corners.
 */
export async function detectCorners(src: string) {
  const img = await loadImage(src);
  const w = 240;
  const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!;
  }
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx = gray[y * w + x + 1]! - gray[y * w + x - 1]!;
      const gy = gray[(y + 1) * w + x]! - gray[(y - 1) * w + x]!;
      if (Math.hypot(gx, gy) > 42) {
        found = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found || maxX - minX < w * 0.2 || maxY - minY < h * 0.2) {
    return [
      { x: 0.04, y: 0.04 },
      { x: 0.96, y: 0.04 },
      { x: 0.96, y: 0.96 },
      { x: 0.04, y: 0.96 },
    ];
  }
  const pad = 2;
  const x0 = Math.max(0, minX - pad) / w;
  const x1 = Math.min(w, maxX + pad) / w;
  const y0 = Math.max(0, minY - pad) / h;
  const y1 = Math.min(h, maxY + pad) / h;
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}
