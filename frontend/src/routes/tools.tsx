import { createFileRoute } from "@tanstack/react-router";
import { ToolsView } from "@/views/ToolsView";

export const Route = createFileRoute("/tools")({
  head: () => ({
    meta: [
      { title: "Tools — convert, edit and secure PDFs" },
      {
        name: "description",
        content:
          "Image to PDF, PDF to image, merge, split, compress, lock, OCR, sign, watermark and more — all offline.",
      },
      { property: "og:title", content: "SapScanner Tools" },
      {
        property: "og:description",
        content: "A full PDF and scanning toolbox that runs entirely in your browser.",
      },
    ],
  }),
  component: ToolsView,
});
