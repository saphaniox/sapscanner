import { createApp } from "./app.js";

const port = Number(process.env["PORT"] ?? 4000);
const host = process.env["HOST"] ?? "0.0.0.0";
const app = createApp();

const server = app.listen(port, host, () => {
  console.log(`SapScanner API listening at http://${host}:${port}`);
});

function shutdown(signal) {
  console.log(`${signal} received. Closing SapScanner API server.`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export default server;
