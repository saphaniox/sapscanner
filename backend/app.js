import express from "express";

import apiRoutes from "./routes/apiRoutes.js";
import { sendError, sendSuccess } from "./views/jsonView.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(setSecurityHeaders);
  app.use(setCorsHeaders);
  app.use("/api/auth", rateLimit({ keyPrefix: "auth", max: 60, windowMs: 15 * 60 * 1000 }));
  app.use("/api/admin", rateLimit({ keyPrefix: "admin", max: 60, windowMs: 60 * 1000 }));
  app.use("/api/conversion", rateLimit({ keyPrefix: "conversion", max: 20, windowMs: 60 * 1000 }));
  app.use("/api/storage", rateLimit({ keyPrefix: "storage", max: 120, windowMs: 60 * 1000 }));
  app.use(express.json({ limit: process.env["JSON_LIMIT"] ?? "25mb" }));
  app.use(express.urlencoded({ extended: true }));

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
  const requestOrigin = req.get("origin");
  const allowedOrigins = getAllowedOrigins();

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (requestOrigin) {
    if (!allowedOrigins.includes(requestOrigin)) {
      return sendError(res, 403, "Origin is not allowed");
    }
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
}

function setSecurityHeaders(_req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );

  if (process.env["NODE_ENV"] === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  next();
}

const buckets = new Map();

function rateLimit({ keyPrefix, max, windowMs }) {
  return (req, res, next) => {
    if (req.method === "OPTIONS") return next();

    const now = Date.now();
    const key = `${keyPrefix}:${req.ip || req.socket.remoteAddress || "unknown"}`;
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    current.count += 1;
    if (current.count > max) {
      res.setHeader("Retry-After", Math.ceil((current.resetAt - now) / 1000));
      return sendError(res, 429, "Too many requests. Please wait a moment and try again.");
    }

    next();
  };
}

function getAllowedOrigins() {
  const configured = process.env["FRONTEND_ORIGIN"];
  if (configured) {
    return configured
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  return [
    "https://localhost",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];
}

export default createApp;
