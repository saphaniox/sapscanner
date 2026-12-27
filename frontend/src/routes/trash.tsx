import { createFileRoute } from "@tanstack/react-router";
import { TrashView } from "@/views/TrashView";

export const Route = createFileRoute("/trash")({
  head: () => ({
    meta: [
      { title: "Recycle bin — SapScanner" },
      {
        name: "description",
        content: "Restore deleted scans or remove them permanently from this device.",
      },
      { property: "og:title", content: "Recycle bin — SapScanner" },
      { property: "og:description", content: "Restore or permanently delete scanned documents." },
    ],
  }),
  component: TrashView,
});
