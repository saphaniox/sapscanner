import { createFileRoute } from "@tanstack/react-router";
import { HomeView } from "@/views/HomeView";

const TITLE = "SapScanner - Scan documents to PDF on any device";
const DESCRIPTION =
  "SapScanner turns your camera into a professional document scanner: edge detection, scan filters, signatures, multi-page PDFs and OCR text extraction, all stored on your device.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: HomeView,
});
