import { isNativeApp } from "./native";
export const OFFLINE_ROUTES = [
  "/",
  "/scan",
  "/recent",
  "/compress",
  "/files",
  "/tools",
  "/settings",
  "/open",
  "/ai",
  "/trash",
  "/auth",
  "/account",
] as const;

export type OfflineServiceWorkerMessage =
  { type: "OFFLINE_CACHE_READY"; version: string } | { type: "SW_ACTIVATED"; version: string };

export type OfflineSupportOptions = {
  onReady?: (version: string) => void;
  onActivated?: (version: string) => void;
};

export function supportsOfflineApp() {
  return !isNativeApp() && typeof navigator !== "undefined" && "serviceWorker" in navigator;
}

export async function registerOfflineSupport(options: OfflineSupportOptions = {}) {
  if (!supportsOfflineApp()) return null;

  const messageHandler = (event: MessageEvent<OfflineServiceWorkerMessage>) => {
    if (event.data?.type === "OFFLINE_CACHE_READY") {
      options.onReady?.(event.data.version);
    }
    if (event.data?.type === "SW_ACTIVATED") {
      options.onActivated?.(event.data.version);
    }
  };

  navigator.serviceWorker.addEventListener("message", messageHandler);

  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    await warmOfflineCache(registration);
    return () => navigator.serviceWorker.removeEventListener("message", messageHandler);
  } catch {
    navigator.serviceWorker.removeEventListener("message", messageHandler);
    return null;
  }
}

export async function warmOfflineCache(registration?: ServiceWorkerRegistration | null) {
  if (!supportsOfflineApp()) return false;

  const activeRegistration = registration ?? (await serviceWorkerReady());
  if (!activeRegistration) return false;

  const worker =
    activeRegistration.active || activeRegistration.waiting || activeRegistration.installing;

  if (!worker) return false;
  worker.postMessage({ type: "WARM_OFFLINE_CACHE" });
  return true;
}

async function serviceWorkerReady() {
  return Promise.race<ServiceWorkerRegistration | null>([
    navigator.serviceWorker.ready,
    new Promise((resolve) => window.setTimeout(() => resolve(null), 4000)),
  ]);
}
