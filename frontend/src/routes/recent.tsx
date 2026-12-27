import { createFileRoute } from "@tanstack/react-router";
import { RecentView } from "@/views/RecentView";

export const Route = createFileRoute("/recent")({
  head: () => ({
    meta: [
      { title: "Recent scans — SapScanner" },
      {
        name: "description",
        content: "Jump back into the documents you scanned, imported or read most recently.",
      },
      { property: "og:title", content: "Recent scans — SapScanner" },
      {
        property: "og:description",
        content: "Your most recently opened scans and imported files.",
      },
    ],
  }),
  component: RecentView,
});
