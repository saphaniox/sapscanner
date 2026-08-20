import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

process.env["AUTH_DATA_FILE"] = path.join(os.tmpdir(), `sapscanner-auth-${Date.now()}.json`);
process.env["AUTH_SECRET"] = "test-secret-for-sapscanner-auth";
delete process.env["GOOGLE_CLIENT_ID"];

const { createApp } = await import("../app.js");

const app = createApp();
const server = app.listen(0, "127.0.0.1");

try {
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.equal(typeof address, "object");
  assert.ok(address?.port);

  const baseUrl = `http://127.0.0.1:${address.port}`;

  const config = await getJson(`${baseUrl}/api/auth/config`);
  assert.equal(config.status, 200);
  assert.equal(config.body.data.methods.email, true);
  assert.equal(config.body.data.methods.phone, true);
  assert.equal(config.body.data.methods.google, false);

  const signup = await postJson(`${baseUrl}/api/auth/signup/email`, {
    name: "Test User",
    email: "test@example.com",
    password: "correct-password",
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.body.data.user.email, "test@example.com");
  assert.equal(signup.body.data.user.plan, "free");
  assert.ok(signup.body.data.token);

  const duplicate = await postJson(`${baseUrl}/api/auth/signup/email`, {
    email: "test@example.com",
    password: "correct-password",
  });
  assert.equal(duplicate.status, 409);

  const login = await postJson(`${baseUrl}/api/auth/login`, {
    identifier: "test@example.com",
    password: "correct-password",
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.user.email, "test@example.com");

  const me = await getJson(`${baseUrl}/api/auth/me`, login.body.data.token);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, "test@example.com");

  const anonymousAdmin = await getJson(`${baseUrl}/api/admin/summary`);
  assert.equal(anonymousAdmin.status, 401);

  const userAdmin = await getJson(`${baseUrl}/api/admin/summary`, login.body.data.token);
  assert.equal(userAdmin.status, 403);

  const phone = await postJson(`${baseUrl}/api/auth/signup/phone`, {
    name: "Phone User",
    phone: "+256700000000",
    password: "correct-password",
  });
  assert.equal(phone.status, 201);
  assert.equal(phone.body.data.user.phone, "+256700000000");

  const phoneLogin = await postJson(`${baseUrl}/api/auth/login`, {
    identifier: "+256700000000",
    password: "correct-password",
  });
  assert.equal(phoneLogin.status, 200);
  assert.equal(phoneLogin.body.data.user.phone, "+256700000000");

  const plans = await getJson(`${baseUrl}/api/plans`);
  assert.equal(plans.status, 200);
  assert.ok(plans.body.data.plans.some((plan) => plan.id === "pro"));

  const ads = await getJson(`${baseUrl}/api/monetization/config`);
  assert.equal(ads.status, 200);
  assert.equal(ads.body.data.provider, "admob");
  assert.equal(ads.body.data.nativeBridgeRequired, true);

  console.log("Backend auth and monetization smoke test passed");
} finally {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
  await fs.rm(process.env["AUTH_DATA_FILE"], { force: true });
}

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return { status: response.status, body: await response.json() };
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}
