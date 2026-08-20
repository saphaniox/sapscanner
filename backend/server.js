import { createApp } from "./app.js";
import { checkDatabaseConnection, closePool, isPostgresEnabled } from "./db/postgres.js";

const port = Number(process.env["PORT"] ?? 4000);
const host = process.env["HOST"] ?? "0.0.0.0";
const app = createApp();

let server;

try {
  if (isPostgresEnabled()) {
    await checkDatabaseConnection();
    console.log("PostgreSQL database connected.");
  } else {
    console.log("PostgreSQL is not configured. Using local development storage.");
  }

  server = app.listen(port, host, () => {
    console.log(`SapScanner API listening at http://${host}:${port}`);
  });
} catch (error) {
  console.error("PostgreSQL database connection failed.", error);
  await closePool();
  process.exitCode = 1;
}

function shutdown(signal) {
  console.log(`${signal} received. Closing SapScanner API server.`);
  if (!server) {
    void closePool().finally(() => process.exit(0));
    return;
  }
  server.close(() => {
    void closePool().finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export default server;
