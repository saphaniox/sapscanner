import assert from "node:assert/strict";

import { createApp } from "../app.js";

const app = createApp();
const server = app.listen(0, "127.0.0.1");

try {
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.equal(typeof address, "object");
  assert.ok(address?.port);

  const baseUrl = `http://127.0.0.1:${address.port}`;

  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthResponse.status, 200);
  const health = await healthResponse.json();
  assert.equal(health.ok, true);
  assert.equal(health.data.service, "SapScanner API");
  assert.equal(health.data.status, "healthy");
  assert.equal(healthResponse.headers.get("x-frame-options"), "DENY");
  assert.equal(healthResponse.headers.get("x-content-type-options"), "nosniff");

  const allowedCors = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "http://localhost:3000" },
  });
  assert.equal(allowedCors.status, 200);
  assert.equal(allowedCors.headers.get("access-control-allow-origin"), "http://localhost:3000");

  const blockedCors = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "https://attacker.example" },
  });
  assert.equal(blockedCors.status, 403);

  const appResponse = await fetch(`${baseUrl}/api/app`);
  assert.equal(appResponse.status, 200);
  const info = await appResponse.json();
  assert.equal(info.ok, true);
  assert.equal(info.data.name, "SapScanner");
  assert.equal(info.data.backend.framework, "Express");
  assert.equal(info.data.backend.architecture, "MVC");

  console.log("Backend MVC API smoke test passed");
} finally {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}
