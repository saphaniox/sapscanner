import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, LANGUAGES, SETTINGS_COPY, type AppSettings } from "@/models/settings";

const SETTINGS_KEY = "sapscanner:settings";
const SETTINGS_EVENT = "sapscanner:settings-changed";
let cachedRaw = "";
let cachedSettings = DEFAULT_SETTINGS;

export function loadSettings(): AppSettings {
  if (typeof localStorage === "undefined") return DEFAULT_SETTINGS;

  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? "";
    if (raw === cachedRaw) return cachedSettings;
    cachedRaw = raw;
    cachedSettings = {
      ...DEFAULT_SETTINGS,
      ...(raw ? (JSON.parse(raw) as Partial<AppSettings>) : {}),
    };
    return cachedSettings;
  } catch {
    cachedRaw = "";
    cachedSettings = DEFAULT_SETTINGS;
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
  cachedRaw = typeof localStorage !== "undefined" ? (localStorage.getItem(SETTINGS_KEY) ?? "") : "";
  cachedSettings = settings;
  applyDocumentLanguage(settings);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function updateSettings(patch: Partial<AppSettings>) {
  const next = { ...loadSettings(), ...patch };
  saveSettings(next);
  return next;
}

export function useSettings() {
  return useSyncExternalStore(subscribeSettings, getSettingsSnapshot, () => DEFAULT_SETTINGS);
}

export function useI18n() {
  const settings = useSettings();
  return {
    settings,
    copy: SETTINGS_COPY[settings.language] ?? SETTINGS_COPY.en,
    direction: getLanguageDirection(settings.language),
  };
}

function getSettingsSnapshot() {
  const settings = loadSettings();
  applyDocumentLanguage(settings);
  return settings;
}

function subscribeSettings(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;

  const onStorage = (event: StorageEvent) => {
    if (event.key === SETTINGS_KEY) callback();
  };

  window.addEventListener(SETTINGS_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SETTINGS_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

function applyDocumentLanguage(settings: AppSettings) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = settings.language;
  document.documentElement.dir = getLanguageDirection(settings.language);
}

function getLanguageDirection(language: AppSettings["language"]) {
  return LANGUAGES.find((item) => item.code === language)?.direction ?? "ltr";
}
