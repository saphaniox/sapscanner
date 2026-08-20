import { createFileRoute } from "@tanstack/react-router";
import { AiView, type AiTask } from "@/views/AiView";

const TASKS: AiTask[] = ["chat", "solver", "translate", "count", "summarise"];

export const Route = createFileRoute("/ai")({
  validateSearch: (search: Record<string, unknown>) => ({
    task: TASKS.includes(search["task"] as AiTask)
      ? (search["task"] as AiTask)
      : ("chat" as AiTask),
  }),
  head: () => ({
    meta: [
      { title: "Document assistant, solver, translation and counting | SapScanner" },
      {
        name: "description",
        content:
          "Ask questions about your scans, solve homework from a photo, translate signs and count objects in SapScanner.",
      },
      { property: "og:title", content: "SapScanner document assistant" },
      {
        property: "og:description",
        content:
          "Document chat, step-by-step solving, photo translation and CountCam in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiPage,
});

function AiPage() {
  const { task } = Route.useSearch();
  return <AiView task={task} />;
}
