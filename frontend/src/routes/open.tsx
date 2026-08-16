import { createFileRoute } from "@tanstack/react-router";
import { ViewerView } from "@/views/ViewerView";

export const Route = createFileRoute("/open")({
  head: () => ({
    meta: [
      { title: "Reader — open PDFs and images in SapScanner" },
      {
        name: "description",
        content:
          "Open and read documents shared from WhatsApp, email or your files: PDFs, images and text, with zoom, text extraction and save to library.",
      },
      { property: "og:title", content: "Reader — SapScanner" },
      {
        property: "og:description",
        content: "Read shared PDFs and images, extract their text and save them to your library.",
      },
    ],
  }),
  component: ViewerView,
});
