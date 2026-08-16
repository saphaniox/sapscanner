import { query, closePool, isPostgresEnabled } from "../db/postgres.js";

if (!isPostgresEnabled()) {
  console.error("DATABASE_URL is required to run migrations.");
  process.exit(1);
}

try {
  await query("SELECT 1");
  console.log("SapScanner PostgreSQL schema is ready.");
} finally {
  await closePool();
}
