import { sendError, sendSuccess } from "../views/jsonView.js";
const usage = new Map();
const SYSTEM = {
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


export async function askAi(req, res) {
  const { task, messages, image, language } = req.body ?? {};
  if (!Object.hasOwn(SYSTEM, task) || !Array.isArray(messages) || !messages.length || messages.length > 12 || messages.some(m => !m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || !m.content.trim() || m.content.length > 8000) || (image !== undefined && (typeof image !== "string" || image.length > 9000000 || !/^data:image\/(png|jpeg|webp);base64,/.test(image))) || (language !== undefined && (typeof language !== "string" || language.length > 40))) return sendError(res, 400, "Invalid assistant input");
  const now = Date.now();
  for (const [key, value] of usage) if (value.reset <= now) usage.delete(key);
  const userKey = `user:${req.user.id}`;
  for (const [key, max] of [[userKey, 10], ["global", 100]]) {
    const bucket = usage.get(key);
    if (bucket && bucket.count >= max) return sendError(res, 429, "AI usage limit reached. Try again in an hour.");
  }
  const key = process.env.SAPSCANNER_AI_API_KEY;
  const model = process.env.SAPSCANNER_AI_MODEL;
  if (!key || !model) return sendError(res, 503, "The assistant is not configured yet.");
  for (const name of [userKey, "global"]) {
    const bucket = usage.get(name) ?? { count: 0, reset: now + 3600000 };
    bucket.count++; usage.set(name, bucket);
  }
  const history = messages.map((m, i) => image && i === messages.length - 1 && m.role === "user" ? { role: m.role, content: [{ type: "text", text: m.content }, { type: "image_url", image_url: { url: image } }] } : { role: m.role, content: m.content });
  try {
    const base = (process.env.SAPSCANNER_AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 2000, messages: [{ role: "system", content: SYSTEM[task] + (task === "translate" ? ` Translate into ${language || "English"}.` : "") }, ...history] }),
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) return sendError(res, response.status === 429 ? 429 : 502, "The assistant is unavailable. Try again later.");
    const result = await response.json();
    const text = result.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) return sendError(res, 502, "The assistant returned no answer. Please retry.");
    return sendSuccess(res, { text: text.trim() });
  } catch { return sendError(res, 502, "The assistant request failed. Please retry."); }
}
