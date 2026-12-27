import assert from "node:assert/strict";
import { wordToPdf } from "../controllers/conversionController.js";
const originalUrl=process.env.GOTENBERG_URL, originalFetch=globalThis.fetch;
const res=()=>({ status(code){this.code=code;return this;},json(body){this.body=body;return this;} });
try {
 delete process.env.GOTENBERG_URL;
 let output=res();await wordToPdf({body:{}},output);assert.equal(output.code,503);
 process.env.GOTENBERG_URL="http://private-converter:3000";
 output=res();await wordToPdf({body:{dataBase64:"invalid"}},output);assert.equal(output.code,400);
 globalThis.fetch=async()=>new Response("%PDF-test");
 output=res();await wordToPdf({body:{dataBase64:Buffer.from([0x50,0x4b,3,4]).toString("base64")}},output);assert.equal(output.body.ok,true);
 globalThis.fetch=async()=>new Response("not a pdf");
 output=res();await wordToPdf({body:{dataBase64:Buffer.from([0x50,0x4b,3,4]).toString("base64")}},output);assert.equal(output.code,502);
 console.log("Conversion configuration, validation and provider-response tests passed");
} finally {globalThis.fetch=originalFetch;if(originalUrl===undefined)delete process.env.GOTENBERG_URL;else process.env.GOTENBERG_URL=originalUrl;}
