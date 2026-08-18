import { detectCorners, normaliseCapture, renderPage } from "@/controllers/imaging";
import { newId, type FilterId, type ScanPage } from "@/models/types";

export async function prepareScanCapture(raw: string, filter: FilterId = "enhance") {
  const { dataUrl, width, height } = await normaliseCapture(raw);
  const corners = await detectCorners(dataUrl);
  const page: ScanPage = {
    id: newId(),
    original: dataUrl,
    image: dataUrl,
    width,
    height,
    filter,
    rotation: 0,
    corners,
  };
  return renderPage(page);
}

export async function dataUrlToImageFile(dataUrl: string, name: string) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const type = blob.type || "image/jpeg";
  return new File([blob], name, { type });
}
