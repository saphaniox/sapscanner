import { createFileRoute } from "@tanstack/react-router";
import { AuthView } from "@/views/AuthView";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in - SapScanner" },
      {
        name: "description",
        content: "Sign in or create a SapScanner account with email, phone number or Google.",
      },
    ],
  }),
  component: AuthView,
});
