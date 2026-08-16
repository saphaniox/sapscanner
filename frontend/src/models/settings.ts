export type LanguageCode = "en" | "es" | "fr" | "pt" | "ar" | "hi" | "zh" | "sw";

export type AppSettings = {
  language: LanguageCode;
  region: string;
  dateFormat: "system" | "dd-mm-yyyy" | "mm-dd-yyyy" | "yyyy-mm-dd";
  pushNotifications: boolean;
  inAppNotifications: boolean;
  updateChannel: "stable" | "early";
};

export const LANGUAGES: Array<{
  code: LanguageCode;
  label: string;
  nativeName: string;
  direction: "ltr" | "rtl";
}> = [
  { code: "en", label: "English", nativeName: "English", direction: "ltr" },
  { code: "es", label: "Spanish", nativeName: "Español", direction: "ltr" },
  { code: "fr", label: "French", nativeName: "Français", direction: "ltr" },
  { code: "pt", label: "Portuguese", nativeName: "Português", direction: "ltr" },
  { code: "ar", label: "Arabic", nativeName: "العربية", direction: "rtl" },
  { code: "hi", label: "Hindi", nativeName: "हिन्दी", direction: "ltr" },
  { code: "zh", label: "Chinese", nativeName: "中文", direction: "ltr" },
  { code: "sw", label: "Swahili", nativeName: "Kiswahili", direction: "ltr" },
];

export const DEFAULT_SETTINGS: AppSettings = {
  language: "en",
  region: "system",
  dateFormat: "system",
  pushNotifications: false,
  inAppNotifications: true,
  updateChannel: "stable",
};

export const SETTINGS_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    language: string;
    notifications: string;
    updates: string;
    backup: string;
    privacy: string;
  }
> = {
  en: {
    title: "Settings",
    subtitle: "Language, notifications, updates, backups and privacy",
    language: "Language and region",
    notifications: "Notifications",
    updates: "App updates",
    backup: "Backup",
    privacy: "Privacy",
  },
  es: {
    title: "Configuración",
    subtitle: "Idioma, notificaciones, actualizaciones, copias y privacidad",
    language: "Idioma y región",
    notifications: "Notificaciones",
    updates: "Actualizaciones",
    backup: "Copia de seguridad",
    privacy: "Privacidad",
  },
  fr: {
    title: "Paramètres",
    subtitle: "Langue, notifications, mises à jour, sauvegardes et confidentialité",
    language: "Langue et région",
    notifications: "Notifications",
    updates: "Mises à jour",
    backup: "Sauvegarde",
    privacy: "Confidentialité",
  },
  pt: {
    title: "Definições",
    subtitle: "Idioma, notificações, atualizações, cópias e privacidade",
    language: "Idioma e região",
    notifications: "Notificações",
    updates: "Atualizações",
    backup: "Cópia de segurança",
    privacy: "Privacidade",
  },
  ar: {
    title: "الإعدادات",
    subtitle: "اللغة والإشعارات والتحديثات والنسخ الاحتياطي والخصوصية",
    language: "اللغة والمنطقة",
    notifications: "الإشعارات",
    updates: "تحديثات التطبيق",
    backup: "النسخ الاحتياطي",
    privacy: "الخصوصية",
  },
  hi: {
    title: "सेटिंग्स",
    subtitle: "भाषा, सूचनाएं, अपडेट, बैकअप और गोपनीयता",
    language: "भाषा और क्षेत्र",
    notifications: "सूचनाएं",
    updates: "ऐप अपडेट",
    backup: "बैकअप",
    privacy: "गोपनीयता",
  },
  zh: {
    title: "设置",
    subtitle: "语言、通知、更新、备份和隐私",
    language: "语言和地区",
    notifications: "通知",
    updates: "应用更新",
    backup: "备份",
    privacy: "隐私",
  },
  sw: {
    title: "Mipangilio",
    subtitle: "Lugha, arifa, masasisho, hifadhi na faragha",
    language: "Lugha na eneo",
    notifications: "Arifa",
    updates: "Masasisho ya programu",
    backup: "Hifadhi nakala",
    privacy: "Faragha",
  },
};
