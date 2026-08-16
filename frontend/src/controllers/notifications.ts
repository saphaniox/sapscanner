export type InAppNotification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

const API_BASE = import.meta.env["VITE_API_BASE_URL"] ?? "http://127.0.0.1:4000";
const NOTIFICATIONS_KEY = "sapscanner:notifications";

export function listInAppNotifications(): InAppNotification[] {
  if (typeof localStorage === "undefined") return [];

  try {
    return JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) ?? "[]") as InAppNotification[];
  } catch {
    return [];
  }
}

export function addInAppNotification(title: string, body: string) {
  const notification: InAppNotification = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    body,
    read: false,
    createdAt: new Date().toISOString(),
  };
  const next = [notification, ...listInAppNotifications()].slice(0, 50);
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("sapscanner:notification", { detail: notification }));
  return notification;
}

export function markAllNotificationsRead() {
  const next = listInAppNotifications().map((item) => ({ ...item, read: true }));
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next));
  return next;
}

export async function getPushConfig() {
  const response = await fetch(`${API_BASE}/api/notifications/config`);
  if (!response.ok) throw new Error("Could not read push notification settings");
  const payload = (await response.json()) as {
    data: { configured: boolean; publicKey: string };
  };
  return payload.data;
}

export async function enablePushNotifications() {
  if (!("Notification" in window)) {
    throw new Error("This browser does not support notifications");
  }
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("This browser does not support push notifications");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notifications were not allowed");

  const config = await getPushConfig();
  if (!config.configured || !config.publicKey) {
    throw new Error("Push notifications need SAPSCANNER_VAPID_PUBLIC_KEY on the backend");
  }

  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.publicKey),
    }));

  const response = await fetch(`${API_BASE}/api/notifications/subscribe`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(subscription),
  });
  if (!response.ok) throw new Error("Could not save push notification subscription");
  return subscription;
}

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = `${value}${padding}`.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}
