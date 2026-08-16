import express from "express";

import apiRoutes from "./routes/apiRoutes.js";
import { sendError, sendSuccess } from "./views/jsonView.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: process.env["JSON_LIMIT"] ?? "25mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(setCorsHeaders);

  app.get("/", (_req, res) =>
    sendSuccess(res, {
      name: "SapScanner API",
      health: "/api/health",
      app: "/api/app",
    }),
  );

  app.use("/api", apiRoutes);

  app.use((req, res) => {
    sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    sendError(res, 500, "Internal server error");
  });

  return app;
}

function setCorsHeaders(req, res, next) {
  const origin = process.env["FRONTEND_ORIGIN"] ?? "http://localhost:3000";

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
}

export default createApp;
