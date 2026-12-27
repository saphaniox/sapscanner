/** QR / barcode decoding from an image, using the platform detector when available. */
export async function decodeCode(image: string): Promise<string | null> {
  const img = new Image();
  img.src = image;
  await img.decode();

  const Detector = (
    window as unknown as {
      BarcodeDetector?: new (o?: unknown) => {
        detect: (s: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
      };
    }
  ).BarcodeDetector;
  if (Detector) {
    try {
      const detector = new Detector();
      const found = await detector.detect(img);
      if (found[0]?.rawValue) return found[0].rawValue;
    } catch {
      // fall through to the JS decoder
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const jsQR = (await import("jsqr")).default;
  return jsQR(data.data, data.width, data.height)?.data ?? null;
}
