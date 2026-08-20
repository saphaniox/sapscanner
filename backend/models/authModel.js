import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { isPostgresEnabled, query } from "../db/postgres.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_FILE = path.join(__dirname, "..", "data", "users.json");
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
const PASSWORD_ITERATIONS = 210000;
const PASSWORD_KEY_LENGTH = 32;

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    currency: "USD",
    interval: "month",
    features: ["Local scanning", "PDF tools", "Limited assistant access", "Ads supported"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 4.99,
    currency: "USD",
    interval: "month",
    features: ["No ads", "Priority assistant tools", "Batch workflows", "Premium support"],
  },
  {
    id: "team",
    name: "Team",
    price: 12.99,
    currency: "USD",
    interval: "month",
    features: [
      "Everything in Pro",
      "Shared team workspace",
      "Admin controls",
      "Compliance exports",
    ],
  },
];

export function getAuthConfig() {
  return {
    methods: {
      email: true,
      phone: true,
      google: Boolean(process.env["GOOGLE_CLIENT_ID"]),
    },
    googleClientId: process.env["GOOGLE_CLIENT_ID"] ?? "",
    phoneFormat: "E.164, for example +256700000000",
    minimumPasswordLength: 8,
    tokenTtlSeconds: TOKEN_TTL_SECONDS,
  };
}

export async function createEmailUser({ email, password, name }) {
  const normalizedEmail = normalizeEmail(email);
  validatePassword(password);

  const store = await readStore();
  if (store.users.some((user) => user.email === normalizedEmail)) {
    throw httpError(409, "That email is already registered");
  }

  const passwordRecord = hashPassword(password);
  const user = {
    id: newId(),
    name: cleanName(name) || normalizedEmail.split("@")[0],
    email: normalizedEmail,
    phone: "",
    providers: ["password"],
    role: "user",
    plan: "free",
    emailVerified: false,
    phoneVerified: false,
    password: passwordRecord,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.users.push(user);
  await writeStore(store);
  return createSession(user);
}

export async function createPhoneUser({ phone, password, name }) {
  const normalizedPhone = normalizePhone(phone);
  validatePassword(password);

  const store = await readStore();
  if (store.users.some((user) => user.phone === normalizedPhone)) {
    throw httpError(409, "That phone number is already registered");
  }

  const passwordRecord = hashPassword(password);
  const user = {
    id: newId(),
    name: cleanName(name) || normalizedPhone,
    email: "",
    phone: normalizedPhone,
    providers: ["password"],
    role: "user",
    plan: "free",
    emailVerified: false,
    phoneVerified: false,
    password: passwordRecord,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.users.push(user);
  await writeStore(store);
  return createSession(user);
}

export async function signInWithPassword({ identifier, password }) {
  const cleanIdentifier = String(identifier ?? "").trim();
  if (!cleanIdentifier || !password) {
    throw httpError(400, "Email or phone and password are required");
  }

  const store = await readStore();
  const lookup = cleanIdentifier.includes("@")
    ? normalizeEmail(cleanIdentifier)
    : normalizePhone(cleanIdentifier);
  const user = store.users.find((entry) => entry.email === lookup || entry.phone === lookup);

  if (!user?.password || !verifyPassword(password, user.password)) {
    throw httpError(401, "Invalid login details");
  }

  user.lastLoginAt = new Date().toISOString();
  user.updatedAt = new Date().toISOString();
  await writeStore(store);
  return createSession(user);
}

export async function signInWithGoogle({ credential }) {
  const profile = await verifyGoogleCredential(credential);
  const store = await readStore();
  const now = new Date().toISOString();
  let user = store.users.find((entry) => entry.googleSub === profile.sub);

  if (!user && profile.email) {
    user = store.users.find((entry) => entry.email === profile.email);
  }

  if (user) {
    user.googleSub = profile.sub;
    user.email = user.email || profile.email;
    user.name = user.name || profile.name || profile.email.split("@")[0];
    user.avatarUrl = profile.picture;
    user.emailVerified = profile.emailVerified;
    user.providers = unique([...(user.providers ?? []), "google"]);
    user.lastLoginAt = now;
    user.updatedAt = now;
  } else {
    user = {
      id: newId(),
      name: profile.name || profile.email.split("@")[0],
      email: profile.email,
      phone: "",
      googleSub: profile.sub,
      avatarUrl: profile.picture,
      providers: ["google"],
      role: "user",
      plan: "free",
      emailVerified: profile.emailVerified,
      phoneVerified: false,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };
    store.users.push(user);
  }

  await writeStore(store);
  return createSession(user);
}

export async function getUserFromToken(token) {
  const payload = verifySessionToken(token);
  const store = await readStore();
  const user = store.users.find((entry) => entry.id === payload.sub);
  if (!user) throw httpError(401, "Session expired or user no longer exists");
  return publicUser(user);
}

export function getPublicPlans() {
  return PLANS;
}

function createSession(user) {
  return {
    token: signSessionToken(user),
    expiresAt: new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString(),
    user: publicUser(user),
  };
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl ?? "",
    providers: user.providers ?? [],
    role: user.role,
    plan: user.plan,
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

function signSessionToken(user) {
  const header = base64UrlJson({ alg: "HS256", typ: "JWT" });
  const payload = base64UrlJson({
    sub: user.id,
    role: user.role,
    plan: user.plan,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  });
  const signature = hmac(`${header}.${payload}`);
  return `${header}.${payload}.${signature}`;
}

function verifySessionToken(token) {
  const parts = String(token ?? "").split(".");
  if (parts.length !== 3) throw httpError(401, "Missing or invalid session");

  const [header, payload, signature] = parts;
  const expected = hmac(`${header}.${payload}`);
  if (!timingSafeEqual(signature, expected)) throw httpError(401, "Missing or invalid session");

  let decoded;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw httpError(401, "Missing or invalid session");
  }

  if (!decoded.sub || decoded.exp < Math.floor(Date.now() / 1000)) {
    throw httpError(401, "Session expired");
  }
  return decoded;
}

async function verifyGoogleCredential(credential) {
  if (!process.env["GOOGLE_CLIENT_ID"]) {
    throw httpError(503, "Google sign-in is not configured on this server");
  }
  if (!credential) throw httpError(400, "Google credential is required");

  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
  );
  if (!response.ok) throw httpError(401, "Google sign-in could not be verified");

  const payload = await response.json();
  if (payload.aud !== process.env["GOOGLE_CLIENT_ID"]) {
    throw httpError(401, "Google credential was issued for another app");
  }
  if (payload.email_verified !== "true" && payload.email_verified !== true) {
    throw httpError(401, "Google account email is not verified");
  }

  return {
    sub: payload.sub,
    email: normalizeEmail(payload.email),
    emailVerified: true,
    name: cleanName(payload.name),
    picture: payload.picture || "",
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("base64url");
  const hash = crypto
    .pbkdf2Sync(password, salt, PASSWORD_ITERATIONS, PASSWORD_KEY_LENGTH, "sha256")
    .toString("base64url");
  return { algorithm: "pbkdf2-sha256", iterations: PASSWORD_ITERATIONS, salt, hash };
}

function verifyPassword(password, record) {
  const hash = crypto
    .pbkdf2Sync(password, record.salt, record.iterations, PASSWORD_KEY_LENGTH, "sha256")
    .toString("base64url");
  return timingSafeEqual(hash, record.hash);
}

function hmac(value) {
  return crypto.createHmac("sha256", authSecret()).update(value).digest("base64url");
}

function authSecret() {
  if (process.env["NODE_ENV"] === "production" && !process.env["AUTH_SECRET"]) {
    throw new Error("AUTH_SECRET is required in production");
  }

  return (
    process.env["AUTH_SECRET"] ||
    crypto
      .createHash("sha256")
      .update(`${os.hostname()}:sapscanner-development-secret`)
      .digest("base64url")
  );
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function base64UrlJson(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

async function readStore() {
  if (isPostgresEnabled()) {
    const result = await query(
      `SELECT id, name, email, phone, google_sub, avatar_url, providers, role, plan,
        email_verified, phone_verified, password, created_at, updated_at, last_login_at
       FROM users
       ORDER BY created_at DESC`,
    );
    return { users: result.rows.map(userFromRow) };
  }

  const file = dataFile();
  try {
    const parsed = JSON.parse(await fs.readFile(file, "utf8"));
    return { users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch (error) {
    if (error.code === "ENOENT") return { users: [] };
    throw error;
  }
}

async function writeStore(store) {
  if (isPostgresEnabled()) {
    for (const user of store.users) {
      await query(
        `INSERT INTO users (
          id, name, email, phone, google_sub, avatar_url, providers, role, plan,
          email_verified, phone_verified, password, created_at, updated_at, last_login_at
        )
        VALUES ($1, $2, NULLIF($3, ''), NULLIF($4, ''), NULLIF($5, ''), NULLIF($6, ''),
          $7::jsonb, $8, $9, $10, $11, $12::jsonb, $13, $14, $15)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          google_sub = EXCLUDED.google_sub,
          avatar_url = EXCLUDED.avatar_url,
          providers = EXCLUDED.providers,
          role = EXCLUDED.role,
          plan = EXCLUDED.plan,
          email_verified = EXCLUDED.email_verified,
          phone_verified = EXCLUDED.phone_verified,
          password = EXCLUDED.password,
          updated_at = EXCLUDED.updated_at,
          last_login_at = EXCLUDED.last_login_at`,
        [
          user.id,
          user.name,
          user.email ?? "",
          user.phone ?? "",
          user.googleSub ?? "",
          user.avatarUrl ?? "",
          JSON.stringify(user.providers ?? []),
          user.role ?? "user",
          user.plan ?? "free",
          Boolean(user.emailVerified),
          Boolean(user.phoneVerified),
          JSON.stringify(user.password ?? null),
          user.createdAt,
          user.updatedAt ?? new Date().toISOString(),
          user.lastLoginAt ?? null,
        ],
      );
    }
    return;
  }

  const file = dataFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify({ users: store.users }, null, 2));
}

function userFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    googleSub: row.google_sub ?? "",
    avatarUrl: row.avatar_url ?? "",
    providers: row.providers ?? [],
    role: row.role,
    plan: row.plan,
    emailVerified: row.email_verified,
    phoneVerified: row.phone_verified,
    password: row.password ?? undefined,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    lastLoginAt: row.last_login_at ? toIso(row.last_login_at) : undefined,
  };
}

function toIso(value) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function dataFile() {
  return process.env["AUTH_DATA_FILE"] || DEFAULT_DATA_FILE;
}

function normalizeEmail(email) {
  const value = String(email ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw httpError(400, "Enter a valid email address");
  }
  return value;
}

function normalizePhone(phone) {
  const value = String(phone ?? "").replace(/[\s().-]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(value)) {
    throw httpError(400, "Enter a valid phone number with country code, for example +256700000000");
  }
  return value;
}

function validatePassword(password) {
  if (String(password ?? "").length < 8) {
    throw httpError(400, "Password must be at least 8 characters");
  }
}

function cleanName(name) {
  return String(name ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function newId() {
  return crypto.randomUUID();
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
