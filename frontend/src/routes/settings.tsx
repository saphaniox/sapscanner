import { createFileRoute } from "@tanstack/react-router";
import { SettingsView } from "@/views/SettingsView";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings - SapScanner" },
      {
        name: "description",
        content:
          "Manage SapScanner languages, regions, notifications, updates, backups and privacy.",
      },
      { property: "og:title", content: "Settings - SapScanner" },
      {
        property: "og:description",
        content: "Professional app settings for international users and administrators.",
      },
    ],
  }),
  component: SettingsView,
});
