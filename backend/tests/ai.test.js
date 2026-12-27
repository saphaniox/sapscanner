import assert from "node:assert/strict";
import { askAi } from "../controllers/aiController.js";
const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
const req = { user: { id: "ai-test" }, body: { task: "chat", messages: [{ role: "user", content: "Hello" }] } };
let res = response();
await askAi({ ...req, body: { task: "invalid", messages: [] } }, res);
assert.equal(res.code, 400);
const originalFetch = globalThis.fetch;
const originalKey = process.env.SAPSCANNER_AI_API_KEY;
const originalModel = process.env.SAPSCANNER_AI_MODEL;
try {
 process.env.SAPSCANNER_AI_API_KEY = "test"; process.env.SAPSCANNER_AI_MODEL = "test";
 globalThis.fetch = async () => Response.json({ choices: [{ message: { content: "Answer" } }] });
 for (let i = 0; i < 10; i++) { res = response(); await askAi(req, res); assert.equal(res.code, 200); assert.equal(res.body.data.text, "Answer"); }
 res = response(); await askAi(req, res); assert.equal(res.code, 429);
} finally {
 globalThis.fetch = originalFetch;
 if (originalKey === undefined) delete process.env.SAPSCANNER_AI_API_KEY; else process.env.SAPSCANNER_AI_API_KEY = originalKey;
 if (originalModel === undefined) delete process.env.SAPSCANNER_AI_MODEL; else process.env.SAPSCANNER_AI_MODEL = originalModel;
}
console.log("AI validation, response and usage-limit tests passed");
