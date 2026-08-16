import { createFileRoute } from "@tanstack/react-router";
import { AccountView } from "@/views/AccountView";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account - SapScanner" },
      {
        name: "description",
        content: "Manage your SapScanner account, login methods and premium package status.",
      },
    ],
  }),
  component: AccountView,
});
