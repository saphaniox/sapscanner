import { isPostgresEnabled, query } from "../db/postgres.js";

const notificationSubscriptions = new Map();
const notifications = [];

const defaultUpdatePolicy = {
  mode: "optional",
  version: "1.0.0",
  title: "SapScanner update available",
  message: "A new version is ready with the latest fixes and improvements.",
  updatedAt: new Date().toISOString(),
};

let updatePolicy = { ...defaultUpdatePolicy };

export async function getAdminSummary() {
  if (isPostgresEnabled()) {
    const [notificationRows, subscriptionRows, policy] = await Promise.all([
      query(
        `SELECT id, title, body, audience, created_at
         FROM notifications
         ORDER BY created_at DESC
         LIMIT 20`,
      ),
      query("SELECT count(*)::int AS count FROM push_subscriptions"),
      readUpdatePolicy(),
    ]);

    return {
      notifications: notificationRows.rows.map(notificationFromRow),
      subscriptionCount: subscriptionRows.rows[0]?.count ?? 0,
      updatePolicy: policy,
      push: getPushConfig(),
    };
  }

  return {
    notifications: notifications.slice(0, 20),
    subscriptionCount: notificationSubscriptions.size,
    updatePolicy,
    push: getPushConfig(),
  };
}

export function getPushConfig() {
  return {
    configured: Boolean(process.env["SAPSCANNER_VAPID_PUBLIC_KEY"]),
    publicKey: process.env["SAPSCANNER_VAPID_PUBLIC_KEY"] ?? "",
  };
}

export async function saveSubscription(subscription) {
  const key = subscription?.endpoint;
  if (!key) throw new Error("Push subscription endpoint is required");

  if (isPostgresEnabled()) {
    await query(
      `INSERT INTO push_subscriptions (endpoint, subscription, created_at)
       VALUES ($1, $2::jsonb, now())
       ON CONFLICT (endpoint) DO UPDATE SET
         subscription = EXCLUDED.subscription,
         created_at = EXCLUDED.created_at`,
      [key, JSON.stringify(subscription)],
    );
    const count = await query("SELECT count(*)::int AS count FROM push_subscriptions");
    return { subscriptionCount: count.rows[0]?.count ?? 0 };
  }

  notificationSubscriptions.set(key, {
    subscription,
    createdAt: new Date().toISOString(),
  });
  return { subscriptionCount: notificationSubscriptions.size };
}

export async function createNotification(input) {
  const now = new Date().toISOString();
  const notification = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: String(input?.title ?? "SapScanner"),
    body: String(input?.body ?? ""),
    audience: String(input?.audience ?? "all"),
    createdAt: now,
  };

  if (isPostgresEnabled()) {
    await query(
      `INSERT INTO notifications (id, title, body, audience, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [notification.id, notification.title, notification.body, notification.audience, notification.createdAt],
    );
    return notification;
  }

  notifications.unshift(notification);
  return notification;
}

export async function setUpdatePolicy(input) {
  const mode = input?.mode === "required" ? "required" : "optional";
  const next = {
    mode,
    version: String(input?.version ?? updatePolicy.version),
    title: String(input?.title ?? updatePolicy.title),
    message: String(input?.message ?? updatePolicy.message),
    updatedAt: new Date().toISOString(),
  };

  if (isPostgresEnabled()) {
    await query(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ('update_policy', $1::jsonb, now())
       ON CONFLICT (key) DO UPDATE SET
         value = EXCLUDED.value,
         updated_at = EXCLUDED.updated_at`,
      [JSON.stringify(next)],
    );
    return next;
  }

  updatePolicy = next;
  return updatePolicy;
}

async function readUpdatePolicy() {
  const result = await query("SELECT value FROM app_settings WHERE key = 'update_policy'");
  return result.rows[0]?.value ?? defaultUpdatePolicy;
}

function notificationFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    audience: row.audience,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}
