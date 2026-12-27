import { createFileRoute } from "@tanstack/react-router";
import { CompressView } from "@/views/CompressView";

export const Route = createFileRoute("/compress")({
  head: () => ({
    meta: [
      { title: "Compress files — photos, videos and PDFs | SapScanner" },
      {
        name: "description",
        content:
          "Shrink photos, videos and PDFs by up to 90% directly on your device. Nothing is uploaded and quality stays sharp.",
      },
      { property: "og:title", content: "Compress files on your device — SapScanner" },
      {
        property: "og:description",
        content: "Up to 90% smaller photos, videos and PDFs, compressed offline in your browser.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CompressView,
});
