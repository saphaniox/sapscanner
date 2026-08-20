import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pool;
let schemaReady = false;

export function isPostgresEnabled() {
  return Boolean(process.env["DATABASE_URL"]);
}

export async function checkDatabaseConnection() {
  if (!isPostgresEnabled()) return false;
  await query("SELECT 1");
  return true;
}

export async function query(text, params = []) {
  const activePool = await getPool();
  await ensureSchema(activePool);
  return activePool.query(text, params);
}

export async function closePool() {
  if (!pool) return;
  await pool.end();
  pool = undefined;
  schemaReady = false;
}

async function getPool() {
  if (!isPostgresEnabled()) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (pool) return pool;

  let pg;
  try {
    pg = await import("pg");
  } catch {
    throw new Error("PostgreSQL support needs the backend dependency `pg`. Run `npm install`.");
  }

  pool = new pg.Pool({
    connectionString: process.env["DATABASE_URL"],
    max: Number(process.env["DATABASE_POOL_MAX"] ?? 10),
    ssl:
      process.env["DATABASE_SSL"] === "true"
        ? { rejectUnauthorized: process.env["DATABASE_SSL_REJECT_UNAUTHORIZED"] === "true" }
        : undefined,
  });

  return pool;
}

async function ensureSchema(activePool) {
  if (schemaReady || process.env["DATABASE_AUTO_MIGRATE"] === "false") return;

  const schema = await fs.readFile(path.join(__dirname, "schema.sql"), "utf8");
  await activePool.query(schema);
  schemaReady = true;
}
