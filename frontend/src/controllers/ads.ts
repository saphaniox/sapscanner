import type { AuthUser } from "@/controllers/auth";

const API_BASE = import.meta.env["VITE_API_BASE_URL"] ?? "http://127.0.0.1:4000";
const CONSENT_KEY = "sapscanner:ad-consent";

export type AdConsent = "unknown" | "accepted" | "declined";
export type AdPlacement = "home-feed" | "tools-feed";

export type MonetizationConfig = {
  provider: "admob";
  enabled: boolean;
  testMode: boolean;
  nativeBridgeRequired: boolean;
  premiumRemovesAds: boolean;
  consentRequired: boolean;
  nonPersonalizedDefault: boolean;
  appId: string;
  units: {
    banner: string;
    interstitial: string;
    rewarded: string;
  };
  placements: Array<{
    id: AdPlacement;
    type: "banner";
    screen: string;
    policy: string;
  }>;
};

export function getAdConsent(): AdConsent {
  if (typeof localStorage === "undefined") return "unknown";
  return (localStorage.getItem(CONSENT_KEY) as AdConsent | null) ?? "unknown";
}

export function setAdConsent(consent: Exclude<AdConsent, "unknown">) {
  localStorage.setItem(CONSENT_KEY, consent);
}

export async function fetchMonetizationConfig() {
  const response = await fetch(`${API_BASE}/api/monetization/config`);
  const payload = (await response.json()) as { ok: boolean; data?: MonetizationConfig };
  if (!response.ok || !payload.ok || !payload.data) {
    throw new Error("Ad configuration could not be loaded");
  }
  return payload.data;
}

export function shouldShowAds(user: AuthUser | null, config: MonetizationConfig | null) {
  if (!config?.enabled) return false;
  if (config.premiumRemovesAds && (user?.plan === "pro" || user?.plan === "team")) return false;
  return true;
}

export function hasNativeAdMobBridge() {
  const win = window as unknown as {
    Capacitor?: { Plugins?: { AdMob?: unknown } };
    cordova?: { plugins?: { admob?: unknown } };
  };
  return Boolean(win.Capacitor?.Plugins?.AdMob || win.cordova?.plugins?.admob);
}
