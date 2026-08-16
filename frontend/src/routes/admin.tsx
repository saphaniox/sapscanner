import { createFileRoute } from "@tanstack/react-router";
import { AdminView } from "@/views/AdminView";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard - SapScanner" },
      {
        name: "description",
        content: "Manage SapScanner notifications, update policy and operational settings.",
      },
      { property: "og:title", content: "SapScanner Admin Dashboard" },
      {
        property: "og:description",
        content: "Control in-app notices, push readiness and required or optional updates.",
      },
    ],
  }),
  component: AdminView,
});
