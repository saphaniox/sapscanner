import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export function getSapScannerAssistantModel() {
  const model = process.env["SAPSCANNER_AI_MODEL"];
  if (!model) throw new Error("The assistant model is not configured for this app yet.");
  return model;
}

export function createSapScannerAssistantProvider(apiKey: string) {
  const baseURL = process.env["SAPSCANNER_AI_BASE_URL"] ?? "https://api.openai.com/v1";

  return createOpenAICompatible({
    name: "sapscanner-assistant",
    baseURL,
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });
}
