import { createFileRoute } from "@tanstack/react-router";
import { FilesView } from "@/views/FilesView";

export const Route = createFileRoute("/files")({
  head: () => ({
    meta: [
      { title: "Files — SapScanner document library" },
      {
        name: "description",
        content: "Browse, search, favourite and organise every scan stored on your device.",
      },
      { property: "og:title", content: "Files — SapScanner" },
      {
        property: "og:description",
        content: "Browse, search and organise your scanned documents and folders.",
      },
    ],
  }),
  component: FilesView,
});
