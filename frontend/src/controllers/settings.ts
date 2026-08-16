import { DEFAULT_SETTINGS, type AppSettings } from "@/models/settings";

const SETTINGS_KEY = "sapscanner:settings";

export function loadSettings(): AppSettings {
  if (typeof localStorage === "undefined") return DEFAULT_SETTINGS;

  try {
    return {
      ...DEFAULT_SETTINGS,
      ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as Partial<AppSettings>),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  document.documentElement.lang = settings.language;
  document.documentElement.dir = settings.language === "ar" ? "rtl" : "ltr";
}

export function updateSettings(patch: Partial<AppSettings>) {
  const next = { ...loadSettings(), ...patch };
  saveSettings(next);
  return next;
}
