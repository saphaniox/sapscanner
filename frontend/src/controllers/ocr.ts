import { validateOcrLanguage } from "@/models/ocr";
/** Browser-only OCR. Tesseract is heavy, so it is imported lazily on demand. */
export async function recognise(
  image: string,
  onProgress?: (pct: number) => void,
  language = "eng",
) {
  validateOcrLanguage(language);
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(language, 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress?.(Math.round(m.progress * 100));
    },
  });
  try {
    const { data } = await worker.recognize(image);
    return data.text.trim();
  } finally {
    await worker.terminate();
  }
}
