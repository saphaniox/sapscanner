import { createFileRoute } from "@tanstack/react-router";
import { AiView, type AiTask } from "@/views/AiView";

const TASKS: AiTask[] = ["chat", "solver", "translate", "count", "summarise"];

export const Route = createFileRoute("/ai")({
  validateSearch: (search: Record<string, unknown>) => ({
    task: TASKS.includes(search["task"] as AiTask) ? (search["task"] as AiTask) : ("chat" as AiTask),
  }),
  head: () => ({
    meta: [
      { title: "AI assistant — chat, solve, translate and count | SapScanner" },
      {
        name: "description",
        content:
          "Ask questions about your scans, solve homework from a photo, translate signs and count objects — all in SapScanner.",
      },
      { property: "og:title", content: "SapScanner AI assistant" },
      {
        property: "og:description",
        content: "Document chat, Solver AI, photo translation and CountCam in one place.",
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