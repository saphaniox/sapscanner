import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Message = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(8000),
});

const AskInput = z.object({
  /** Which assistant persona to use. */
  task: z.enum(["chat", "solver", "translate", "count", "summarise"]),
  messages: z.array(Message).min(1).max(30),
  /** Optional JPEG/PNG data URL for the vision tasks. */
  image: z.string().max(9_000_000).optional(),
  /** Target language for translation. */
  language: z.string().max(40).optional(),
});

const SYSTEM: Record<z.infer<typeof AskInput>["task"], string> = {
  chat: "You are SapScanner's document assistant. You help people understand, summarise and rewrite scanned documents. Be concise, warm and practical. Use plain language and short paragraphs or bullet lists.",
  solver:
    "You are a patient tutor. Read the problem in the image or text and solve it. Show the working step by step in short numbered steps, then state the final answer on its own line prefixed with 'Answer:'. Cover maths, physics, chemistry and general homework questions.",
  translate:
    "You translate text found in photos. First list the text you can read, then give a natural translation into the requested language. Keep layout hints like headings or bullet points.",
  count:
    "You count objects in photos accurately. Identify what is being counted, give the total as a number on the first line in the form 'Count: N', then briefly explain how the items were grouped.",
  summarise:
    "You summarise documents. Give a two-sentence overview, then the key points as bullets, then any dates, amounts or actions found.",
};

export const askAi = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => AskInput.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env["SAPSCANNER_AI_API_KEY"];
    if (!apiKey) throw new Error("The document assistant is not configured for this app yet.");

    const { streamText } = await import("ai");
    const { createSapScannerAssistantProvider, getSapScannerAssistantModel } =
      await import("./ai-provider.server");
    const provider = createSapScannerAssistantProvider(apiKey);
    const model = getSapScannerAssistantModel();

    const history = data.messages.map((message, index) => {
      const isLastUser = index === data.messages.length - 1 && message.role === "user";
      if (isLastUser && data.image) {
        return {
          role: "user" as const,
          content: [
            { type: "text" as const, text: message.content },
            { type: "image" as const, image: data.image },
          ],
        };
      }
      return { role: message.role, content: message.content };
    });

    const system =
      data.task === "translate"
        ? `${SYSTEM.translate} Translate into ${data.language?.trim() || "English"}.`
        : SYSTEM[data.task];

    try {
      const result = streamText({
        model: provider(model),
        system,
        messages: history,
      });
      const text = await result.text;
      return { text: text.trim() || "The assistant had nothing to add. Try rephrasing." };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/429|rate/i.test(message)) {
        throw new Error("The assistant is busy right now. Try again in a moment.");
      }
      if (/402|credit/i.test(message)) {
        throw new Error("Assistant credits for this app are exhausted.");
      }
      throw new Error("The assistant request failed. Check your connection and try again.");
    }
  });
