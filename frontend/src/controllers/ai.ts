import { apiRequest } from "./auth";
export async function askAi({
  data,
}: {
  data: {
    token: string;
    task: string;
    messages: { role: "user" | "assistant"; content: string }[];
    image?: string;
    language?: string;
  };
}) {
  const { token, ...body } = data;
  return apiRequest<{ text: string }>("/api/ai", { method: "POST", token, body });
}
