export type UpdatePolicy = {
  mode: "optional" | "required";
  version: string;
  title: string;
  message: string;
  updatedAt: string;
};

const API_BASE = import.meta.env["VITE_API_BASE_URL"] ?? "http://127.0.0.1:4000";
const DISMISSED_UPDATE_KEY = "sapscanner:dismissed-update";

export async function fetchUpdatePolicy(): Promise<UpdatePolicy | null> {
  try {
    const response = await fetch(`${API_BASE}/api/admin/summary`);
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: { updatePolicy?: UpdatePolicy } };
    return payload.data?.updatePolicy ?? null;
  } catch {
    return null;
  }
}

export function shouldShowUpdate(policy: UpdatePolicy) {
  if (policy.mode === "required") return true;
  return localStorage.getItem(DISMISSED_UPDATE_KEY) !== policy.version;
}

export function dismissUpdate(version: string) {
  localStorage.setItem(DISMISSED_UPDATE_KEY, version);
}

export async function activateWaitingServiceWorker() {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration?.waiting) {
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
  }
  window.location.reload();
}
