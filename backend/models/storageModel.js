import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { isPostgresEnabled, query } from "../db/postgres.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STORAGE_DIR = path.join(__dirname, "..", "storage");
const FALLBACK_INDEX = path.join(__dirname, "..", "data", "files.json");
const MAX_UPLOAD_BYTES = Number(process.env["MAX_UPLOAD_BYTES"] ?? 25 * 1024 * 1024);

export async function saveStoredFile({ user, name, mimeType, dataBase64 }) {
  const originalName = sanitizeName(name || "upload.bin");
  const cleanMime = String(mimeType || "application/octet-stream");
  const buffer = Buffer.from(String(dataBase64 || ""), "base64");
  if (!buffer.length) throw new Error("File data is required");
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error(`File is too large. Limit is ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)}MB`);
  }

  const id = crypto.randomUUID();
  const extension = path.extname(originalName).slice(0, 12);
  const storedName = `${id}${extension}`;
  const relativePath = path.join(id.slice(0, 2), storedName).replace(/\\/g, "/");
  const absolutePath = path.join(storageDir(), relativePath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, buffer);

  const file = {
    id,
    ownerUserId: user.id,
    originalName,
    storedName,
    mimeType: cleanMime,
    sizeBytes: buffer.length,
    relativePath,
    createdAt: new Date().toISOString(),
  };

  await saveFileMetadata(file);
  return publicFile(file);
}

export async function listStoredFiles(user) {
  if (isPostgresEnabled()) {
    const result = await query(
      `SELECT id, owner_user_id, original_name, stored_name, mime_type, size_bytes, relative_path, created_at
       FROM storage_files
       WHERE owner_user_id = $1 OR $2 = 'admin'
       ORDER BY created_at DESC
       LIMIT 200`,
      [user.id, user.role],
    );
    return result.rows.map(fileFromRow).map(publicFile);
  }

  const files = await readFallbackIndex();
  return files
    .filter((file) => file.ownerUserId === user.id || user.role === "admin")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 200)
    .map(publicFile);
}

export async function getStoredFile(user, id) {
  const file = await findFileMetadata(id);
  if (!file) return null;
  if (file.ownerUserId !== user.id && user.role !== "admin") return null;

  const absolutePath = path.join(storageDir(), file.relativePath);
  return {
    file: publicFile(file),
    buffer: await fs.readFile(absolutePath),
  };
}

async function saveFileMetadata(file) {
  if (isPostgresEnabled()) {
    await query(
      `INSERT INTO storage_files (
        id, owner_user_id, original_name, stored_name, mime_type, size_bytes, relative_path, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        file.id,
        file.ownerUserId,
        file.originalName,
        file.storedName,
        file.mimeType,
        file.sizeBytes,
        file.relativePath,
        file.createdAt,
      ],
    );
    return;
  }

  const files = await readFallbackIndex();
  files.unshift(file);
  await fs.mkdir(path.dirname(FALLBACK_INDEX), { recursive: true });
  await fs.writeFile(FALLBACK_INDEX, JSON.stringify(files, null, 2));
}

async function findFileMetadata(id) {
  if (isPostgresEnabled()) {
    const result = await query(
      `SELECT id, owner_user_id, original_name, stored_name, mime_type, size_bytes, relative_path, created_at
       FROM storage_files
       WHERE id = $1`,
      [id],
    );
    return result.rows[0] ? fileFromRow(result.rows[0]) : null;
  }

  const files = await readFallbackIndex();
  return files.find((file) => file.id === id) ?? null;
}

async function readFallbackIndex() {
  try {
    const parsed = JSON.parse(await fs.readFile(FALLBACK_INDEX, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

function publicFile(file) {
  return {
    id: file.id,
    name: file.originalName,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    createdAt: file.createdAt,
    url: `/api/storage/files/${file.id}/content`,
  };
}

function fileFromRow(row) {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    originalName: row.original_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    relativePath: row.relative_path,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

function storageDir() {
  return process.env["STORAGE_DIR"] || DEFAULT_STORAGE_DIR;
}

function sanitizeName(name) {
  return String(name).replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").slice(0, 160);
}
