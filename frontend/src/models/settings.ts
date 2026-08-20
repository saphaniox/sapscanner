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

export type SettingsCopy = {
  title: string;
  subtitle: string;
  nav: {
    home: string;
    recent: string;
    compress: string;
    files: string;
    tools: string;
    settings: string;
  };
  common: {
    account: string;
    admin: string;
    cancel: string;
    signIn: string;
    signOut: string;
    documents: string;
    pages: string;
    scan: string;
  };
  stats: {
    documents: string;
    pages: string;
    inBin: string;
  };
  account: {
    heading: string;
    signedInAs: string;
    plan: string;
    ads: string;
    adsRemoved: string;
    freePlanSupported: string;
    managePlan: string;
    signInMessage: string;
  };
  language: {
    heading: string;
    displayLanguage: string;
    region: string;
    dateFormat: string;
    useDeviceRegion: string;
    useDeviceFormat: string;
    regions: Record<string, string>;
  };
  notifications: {
    heading: string;
    inApp: string;
    inAppDetail: string;
    push: string;
    pushDetail: string;
    enabled: string;
    enableFailed: string;
    unread: (count: number) => string;
    markRead: string;
    none: string;
  };
  updates: {
    heading: string;
    channel: string;
    stable: string;
    early: string;
    note: string;
  };
  offline: {
    heading: string;
    cachedScreens: (count: number) => string;
    prepared: string;
    enabled: string;
    unavailable: string;
    reconnect: string;
    refresh: string;
    refreshing: string;
    unsupported: string;
  };
  backup: {
    heading: string;
    detail: string;
    export: string;
    restore: string;
    downloaded: string;
    restored: (count: number) => string;
    invalid: string;
  };
  privacy: {
    heading: string;
    detail: string;
  };
};

export const SETTINGS_COPY: Record<LanguageCode, SettingsCopy> = {
  en: {
    title: "Settings",
    subtitle: "Language, notifications, updates, backups and privacy",
    nav: {
      home: "Home",
      recent: "Recent",
      compress: "Compress",
      files: "Files",
      tools: "Tools",
      settings: "Settings",
    },
    common: {
      account: "Account",
      admin: "Admin",
      cancel: "Cancel",
      signIn: "Sign in",
      signOut: "Sign out",
      documents: "Documents",
      pages: "Pages",
      scan: "Scan",
    },
    stats: { documents: "Documents", pages: "Pages", inBin: "In bin" },
    account: {
      heading: "Account",
      signedInAs: "Signed in as",
      plan: "Plan",
      ads: "Ads",
      adsRemoved: "Removed",
      freePlanSupported: "Free plan supported",
      managePlan: "Manage plan",
      signInMessage:
        "Sign in with email, phone number or Google to keep your account ready for premium tools.",
    },
    language: {
      heading: "Language and region",
      displayLanguage: "Display language",
      region: "Region",
      dateFormat: "Date format",
      useDeviceRegion: "Use device region",
      useDeviceFormat: "Use device format",
      regions: {
        US: "United States",
        GB: "United Kingdom",
        UG: "Uganda",
        KE: "Kenya",
        NG: "Nigeria",
        IN: "India",
        AE: "United Arab Emirates",
      },
    },
    notifications: {
      heading: "Notifications",
      inApp: "In-app notifications",
      inAppDetail: "Show product messages and admin notices inside SapScanner.",
      push: "Push notifications",
      pushDetail: "Receive important messages even when the app is closed.",
      enabled: "Push notifications are enabled",
      enableFailed: "Could not enable push notifications",
      unread: (count) => `${count} unread in-app notification${count === 1 ? "" : "s"}`,
      markRead: "Mark read",
      none: "No in-app notifications yet.",
    },
    updates: {
      heading: "App updates",
      channel: "Update channel",
      stable: "Stable updates",
      early: "Early access updates",
      note: "Required updates block the old app until updated. Optional updates include a Later button.",
    },
    offline: {
      heading: "Offline mode",
      cachedScreens: (count) => `${count} core screens cached`,
      prepared:
        "Scanner, files, tools, recent documents and settings are prepared after first launch.",
      enabled: "Offline support enabled",
      unavailable: "Offline support unavailable",
      reconnect: "Server tasks and admin actions reconnect automatically when the network returns.",
      refresh: "Refresh offline",
      refreshing: "Offline files are refreshing",
      unsupported: "Offline mode is not available in this browser",
    },
    backup: {
      heading: "Backup",
      detail: "Export your whole library as a single file, then restore it on another device.",
      export: "Export backup",
      restore: "Restore backup",
      downloaded: "Backup downloaded",
      restored: (count) => `Restored ${count} document${count === 1 ? "" : "s"}`,
      invalid: "That file is not a SapScanner backup",
    },
    privacy: {
      heading: "Privacy",
      detail:
        "Scans, OCR and PDF generation run inside your browser. Push subscriptions are only saved after permission is granted.",
    },
  },
  es: {
    title: "Configuración",
    subtitle: "Idioma, notificaciones, actualizaciones, copias de seguridad y privacidad",
    nav: {
      home: "Inicio",
      recent: "Recientes",
      compress: "Comprimir",
      files: "Archivos",
      tools: "Herramientas",
      settings: "Configuración",
    },
    common: {
      account: "Cuenta",
      admin: "Admin",
      cancel: "Cancelar",
      signIn: "Iniciar sesión",
      signOut: "Cerrar sesión",
      documents: "Documentos",
      pages: "Páginas",
      scan: "Escanear",
    },
    stats: { documents: "Documentos", pages: "Páginas", inBin: "En papelera" },
    account: {
      heading: "Cuenta",
      signedInAs: "Sesión iniciada como",
      plan: "Plan",
      ads: "Anuncios",
      adsRemoved: "Eliminados",
      freePlanSupported: "Plan gratuito con anuncios",
      managePlan: "Gestionar plan",
      signInMessage:
        "Inicia sesión con correo, teléfono o Google para mantener tu cuenta lista para herramientas premium.",
    },
    language: {
      heading: "Idioma y región",
      displayLanguage: "Idioma de la interfaz",
      region: "Región",
      dateFormat: "Formato de fecha",
      useDeviceRegion: "Usar región del dispositivo",
      useDeviceFormat: "Usar formato del dispositivo",
      regions: {
        US: "Estados Unidos",
        GB: "Reino Unido",
        UG: "Uganda",
        KE: "Kenia",
        NG: "Nigeria",
        IN: "India",
        AE: "Emiratos Árabes Unidos",
      },
    },
    notifications: {
      heading: "Notificaciones",
      inApp: "Notificaciones dentro de la app",
      inAppDetail:
        "Muestra mensajes del producto y avisos de administradores dentro de SapScanner.",
      push: "Notificaciones push",
      pushDetail: "Recibe mensajes importantes incluso cuando la app esté cerrada.",
      enabled: "Las notificaciones push están activadas",
      enableFailed: "No se pudieron activar las notificaciones push",
      unread: (count) => `${count} notificación${count === 1 ? "" : "es"} sin leer en la app`,
      markRead: "Marcar leídas",
      none: "Aún no hay notificaciones dentro de la app.",
    },
    updates: {
      heading: "Actualizaciones de la app",
      channel: "Canal de actualización",
      stable: "Actualizaciones estables",
      early: "Actualizaciones anticipadas",
      note: "Las actualizaciones obligatorias bloquean la versión antigua. Las opcionales incluyen un botón Más tarde.",
    },
    offline: {
      heading: "Modo sin conexión",
      cachedScreens: (count) => `${count} pantallas principales guardadas`,
      prepared:
        "Escáner, archivos, herramientas, documentos recientes y configuración se preparan tras el primer inicio.",
      enabled: "Soporte sin conexión activado",
      unavailable: "Soporte sin conexión no disponible",
      reconnect:
        "Las tareas del servidor y de administración se reconectan automáticamente cuando vuelve la red.",
      refresh: "Actualizar sin conexión",
      refreshing: "Los archivos sin conexión se están actualizando",
      unsupported: "El modo sin conexión no está disponible en este navegador",
    },
    backup: {
      heading: "Copia de seguridad",
      detail: "Exporta toda tu biblioteca como un solo archivo y restáurala en otro dispositivo.",
      export: "Exportar copia",
      restore: "Restaurar copia",
      downloaded: "Copia descargada",
      restored: (count) =>
        `${count} documento${count === 1 ? "" : "s"} restaurado${count === 1 ? "" : "s"}`,
      invalid: "Ese archivo no es una copia de SapScanner",
    },
    privacy: {
      heading: "Privacidad",
      detail:
        "Los escaneos, OCR y PDF se generan dentro del navegador. Las suscripciones push solo se guardan después de conceder permiso.",
    },
  },
  fr: {
    title: "Paramètres",
    subtitle: "Langue, notifications, mises à jour, sauvegardes et confidentialité",
    nav: {
      home: "Accueil",
      recent: "Récents",
      compress: "Compresser",
      files: "Fichiers",
      tools: "Outils",
      settings: "Paramètres",
    },
    common: {
      account: "Compte",
      admin: "Admin",
      cancel: "Annuler",
      signIn: "Se connecter",
      signOut: "Se déconnecter",
      documents: "Documents",
      pages: "Pages",
      scan: "Scanner",
    },
    stats: { documents: "Documents", pages: "Pages", inBin: "Corbeille" },
    account: {
      heading: "Compte",
      signedInAs: "Connecté en tant que",
      plan: "Forfait",
      ads: "Publicités",
      adsRemoved: "Supprimées",
      freePlanSupported: "Forfait gratuit avec publicités",
      managePlan: "Gérer le forfait",
      signInMessage:
        "Connectez-vous par e-mail, téléphone ou Google pour garder votre compte prêt pour les outils premium.",
    },
    language: {
      heading: "Langue et région",
      displayLanguage: "Langue d'affichage",
      region: "Région",
      dateFormat: "Format de date",
      useDeviceRegion: "Utiliser la région de l'appareil",
      useDeviceFormat: "Utiliser le format de l'appareil",
      regions: {
        US: "États-Unis",
        GB: "Royaume-Uni",
        UG: "Ouganda",
        KE: "Kenya",
        NG: "Nigeria",
        IN: "Inde",
        AE: "Émirats arabes unis",
      },
    },
    notifications: {
      heading: "Notifications",
      inApp: "Notifications dans l'app",
      inAppDetail: "Affiche les messages produit et les avis administrateur dans SapScanner.",
      push: "Notifications push",
      pushDetail: "Recevez les messages importants même lorsque l'app est fermée.",
      enabled: "Les notifications push sont activées",
      enableFailed: "Impossible d'activer les notifications push",
      unread: (count) =>
        `${count} notification${count === 1 ? "" : "s"} non lue${count === 1 ? "" : "s"} dans l'app`,
      markRead: "Marquer comme lues",
      none: "Aucune notification dans l'app pour le moment.",
    },
    updates: {
      heading: "Mises à jour de l'app",
      channel: "Canal de mise à jour",
      stable: "Mises à jour stables",
      early: "Mises à jour anticipées",
      note: "Les mises à jour obligatoires bloquent l'ancienne app. Les mises à jour optionnelles proposent un bouton Plus tard.",
    },
    offline: {
      heading: "Mode hors ligne",
      cachedScreens: (count) => `${count} écrans principaux mis en cache`,
      prepared:
        "Scanner, fichiers, outils, documents récents et paramètres sont préparés après le premier lancement.",
      enabled: "Prise en charge hors ligne activée",
      unavailable: "Prise en charge hors ligne indisponible",
      reconnect:
        "Les tâches serveur et administrateur se reconnectent automatiquement quand le réseau revient.",
      refresh: "Actualiser hors ligne",
      refreshing: "Les fichiers hors ligne sont en cours d'actualisation",
      unsupported: "Le mode hors ligne n'est pas disponible dans ce navigateur",
    },
    backup: {
      heading: "Sauvegarde",
      detail:
        "Exportez toute votre bibliothèque en un seul fichier, puis restaurez-la sur un autre appareil.",
      export: "Exporter la sauvegarde",
      restore: "Restaurer la sauvegarde",
      downloaded: "Sauvegarde téléchargée",
      restored: (count) =>
        `${count} document${count === 1 ? "" : "s"} restauré${count === 1 ? "" : "s"}`,
      invalid: "Ce fichier n'est pas une sauvegarde SapScanner",
    },
    privacy: {
      heading: "Confidentialité",
      detail:
        "Les scans, l'OCR et la génération PDF s'exécutent dans votre navigateur. Les abonnements push ne sont enregistrés qu'après autorisation.",
    },
  },
  pt: {
    title: "Definições",
    subtitle: "Idioma, notificações, atualizações, cópias de segurança e privacidade",
    nav: {
      home: "Início",
      recent: "Recentes",
      compress: "Comprimir",
      files: "Ficheiros",
      tools: "Ferramentas",
      settings: "Definições",
    },
    common: {
      account: "Conta",
      admin: "Admin",
      cancel: "Cancelar",
      signIn: "Entrar",
      signOut: "Sair",
      documents: "Documentos",
      pages: "Páginas",
      scan: "Digitalizar",
    },
    stats: { documents: "Documentos", pages: "Páginas", inBin: "Na reciclagem" },
    account: {
      heading: "Conta",
      signedInAs: "Sessão iniciada como",
      plan: "Plano",
      ads: "Anúncios",
      adsRemoved: "Removidos",
      freePlanSupported: "Plano gratuito com anúncios",
      managePlan: "Gerir plano",
      signInMessage:
        "Entre com e-mail, telefone ou Google para manter a conta pronta para ferramentas premium.",
    },
    language: {
      heading: "Idioma e região",
      displayLanguage: "Idioma de apresentação",
      region: "Região",
      dateFormat: "Formato da data",
      useDeviceRegion: "Usar região do dispositivo",
      useDeviceFormat: "Usar formato do dispositivo",
      regions: {
        US: "Estados Unidos",
        GB: "Reino Unido",
        UG: "Uganda",
        KE: "Quénia",
        NG: "Nigéria",
        IN: "Índia",
        AE: "Emirados Árabes Unidos",
      },
    },
    notifications: {
      heading: "Notificações",
      inApp: "Notificações na app",
      inAppDetail: "Mostra mensagens do produto e avisos de administradores no SapScanner.",
      push: "Notificações push",
      pushDetail: "Receba mensagens importantes mesmo quando a app estiver fechada.",
      enabled: "As notificações push estão ativadas",
      enableFailed: "Não foi possível ativar as notificações push",
      unread: (count) =>
        `${count} notificação${count === 1 ? "" : "ões"} não lida${count === 1 ? "" : "s"} na app`,
      markRead: "Marcar lidas",
      none: "Ainda não há notificações na app.",
    },
    updates: {
      heading: "Atualizações da app",
      channel: "Canal de atualização",
      stable: "Atualizações estáveis",
      early: "Atualizações antecipadas",
      note: "Atualizações obrigatórias bloqueiam a app antiga. Atualizações opcionais incluem o botão Mais tarde.",
    },
    offline: {
      heading: "Modo offline",
      cachedScreens: (count) => `${count} ecrãs principais em cache`,
      prepared:
        "Scanner, ficheiros, ferramentas, documentos recentes e definições são preparados após a primeira abertura.",
      enabled: "Suporte offline ativado",
      unavailable: "Suporte offline indisponível",
      reconnect:
        "Tarefas do servidor e de admin voltam a ligar automaticamente quando a rede regressa.",
      refresh: "Atualizar offline",
      refreshing: "Os ficheiros offline estão a atualizar",
      unsupported: "O modo offline não está disponível neste navegador",
    },
    backup: {
      heading: "Cópia de segurança",
      detail: "Exporte toda a biblioteca como um único ficheiro e restaure-a noutro dispositivo.",
      export: "Exportar cópia",
      restore: "Restaurar cópia",
      downloaded: "Cópia transferida",
      restored: (count) =>
        `${count} documento${count === 1 ? "" : "s"} restaurado${count === 1 ? "" : "s"}`,
      invalid: "Esse ficheiro não é uma cópia do SapScanner",
    },
    privacy: {
      heading: "Privacidade",
      detail:
        "Digitalizações, OCR e geração de PDF correm no navegador. Subscrições push só são guardadas depois da permissão.",
    },
  },
  ar: {
    title: "الإعدادات",
    subtitle: "اللغة والإشعارات والتحديثات والنسخ الاحتياطي والخصوصية",
    nav: {
      home: "الرئيسية",
      recent: "الأخيرة",
      compress: "ضغط",
      files: "الملفات",
      tools: "الأدوات",
      settings: "الإعدادات",
    },
    common: {
      account: "الحساب",
      admin: "المشرف",
      cancel: "إلغاء",
      signIn: "تسجيل الدخول",
      signOut: "تسجيل الخروج",
      documents: "المستندات",
      pages: "الصفحات",
      scan: "مسح",
    },
    stats: { documents: "المستندات", pages: "الصفحات", inBin: "في السلة" },
    account: {
      heading: "الحساب",
      signedInAs: "مسجل الدخول باسم",
      plan: "الخطة",
      ads: "الإعلانات",
      adsRemoved: "تمت إزالتها",
      freePlanSupported: "الخطة المجانية مدعومة بالإعلانات",
      managePlan: "إدارة الخطة",
      signInMessage:
        "سجّل الدخول بالبريد الإلكتروني أو رقم الهاتف أو Google ليبقى حسابك جاهزًا للأدوات المميزة.",
    },
    language: {
      heading: "اللغة والمنطقة",
      displayLanguage: "لغة العرض",
      region: "المنطقة",
      dateFormat: "تنسيق التاريخ",
      useDeviceRegion: "استخدام منطقة الجهاز",
      useDeviceFormat: "استخدام تنسيق الجهاز",
      regions: {
        US: "الولايات المتحدة",
        GB: "المملكة المتحدة",
        UG: "أوغندا",
        KE: "كينيا",
        NG: "نيجيريا",
        IN: "الهند",
        AE: "الإمارات العربية المتحدة",
      },
    },
    notifications: {
      heading: "الإشعارات",
      inApp: "الإشعارات داخل التطبيق",
      inAppDetail: "عرض رسائل المنتج وتنبيهات المشرف داخل SapScanner.",
      push: "إشعارات الدفع",
      pushDetail: "استلم الرسائل المهمة حتى عندما يكون التطبيق مغلقًا.",
      enabled: "تم تفعيل إشعارات الدفع",
      enableFailed: "تعذر تفعيل إشعارات الدفع",
      unread: (count) => `${count} إشعار غير مقروء داخل التطبيق`,
      markRead: "وضع كمقروء",
      none: "لا توجد إشعارات داخل التطبيق بعد.",
    },
    updates: {
      heading: "تحديثات التطبيق",
      channel: "قناة التحديث",
      stable: "تحديثات مستقرة",
      early: "تحديثات مبكرة",
      note: "التحديثات الإلزامية تمنع استخدام التطبيق القديم حتى يتم التحديث. التحديثات الاختيارية تتضمن زر لاحقًا.",
    },
    offline: {
      heading: "وضع عدم الاتصال",
      cachedScreens: (count) => `تم حفظ ${count} شاشات أساسية`,
      prepared: "يتم تجهيز الماسح والملفات والأدوات والمستندات الأخيرة والإعدادات بعد أول تشغيل.",
      enabled: "دعم عدم الاتصال مفعل",
      unavailable: "دعم عدم الاتصال غير متاح",
      reconnect: "تتصل مهام الخادم والمشرف تلقائيًا عند عودة الشبكة.",
      refresh: "تحديث ملفات عدم الاتصال",
      refreshing: "يتم تحديث ملفات عدم الاتصال",
      unsupported: "وضع عدم الاتصال غير متاح في هذا المتصفح",
    },
    backup: {
      heading: "النسخ الاحتياطي",
      detail: "صدّر مكتبتك كاملة في ملف واحد ثم استعدها على جهاز آخر.",
      export: "تصدير نسخة احتياطية",
      restore: "استعادة نسخة احتياطية",
      downloaded: "تم تنزيل النسخة الاحتياطية",
      restored: (count) => `تمت استعادة ${count} مستند`,
      invalid: "هذا الملف ليس نسخة احتياطية من SapScanner",
    },
    privacy: {
      heading: "الخصوصية",
      detail:
        "تعمل عمليات المسح و OCR وإنشاء PDF داخل المتصفح. لا يتم حفظ اشتراكات الدفع إلا بعد منح الإذن.",
    },
  },
  hi: {
    title: "सेटिंग्स",
    subtitle: "भाषा, सूचनाएं, अपडेट, बैकअप और गोपनीयता",
    nav: {
      home: "होम",
      recent: "हाल के",
      compress: "कंप्रेस",
      files: "फाइलें",
      tools: "टूल्स",
      settings: "सेटिंग्स",
    },
    common: {
      account: "खाता",
      admin: "एडमिन",
      cancel: "रद्द करें",
      signIn: "साइन इन",
      signOut: "साइन आउट",
      documents: "दस्तावेज",
      pages: "पेज",
      scan: "स्कैन",
    },
    stats: { documents: "दस्तावेज", pages: "पेज", inBin: "रीसायकल बिन में" },
    account: {
      heading: "खाता",
      signedInAs: "इस रूप में साइन इन",
      plan: "प्लान",
      ads: "विज्ञापन",
      adsRemoved: "हटा दिए गए",
      freePlanSupported: "फ्री प्लान विज्ञापनों से चलता है",
      managePlan: "प्लान प्रबंधित करें",
      signInMessage:
        "प्रीमियम टूल्स के लिए अपना खाता तैयार रखने हेतु ईमेल, फोन या Google से साइन इन करें.",
    },
    language: {
      heading: "भाषा और क्षेत्र",
      displayLanguage: "डिस्प्ले भाषा",
      region: "क्षेत्र",
      dateFormat: "तारीख का प्रारूप",
      useDeviceRegion: "डिवाइस क्षेत्र उपयोग करें",
      useDeviceFormat: "डिवाइस प्रारूप उपयोग करें",
      regions: {
        US: "संयुक्त राज्य",
        GB: "यूनाइटेड किंगडम",
        UG: "युगांडा",
        KE: "केन्या",
        NG: "नाइजीरिया",
        IN: "भारत",
        AE: "संयुक्त अरब अमीरात",
      },
    },
    notifications: {
      heading: "सूचनाएं",
      inApp: "ऐप के अंदर सूचनाएं",
      inAppDetail: "SapScanner में उत्पाद संदेश और एडमिन नोटिस दिखाएं.",
      push: "पुश सूचनाएं",
      pushDetail: "ऐप बंद होने पर भी महत्वपूर्ण संदेश प्राप्त करें.",
      enabled: "पुश सूचनाएं चालू हैं",
      enableFailed: "पुश सूचनाएं चालू नहीं हो सकीं",
      unread: (count) => `${count} अपठित इन-ऐप सूचना`,
      markRead: "पढ़ा हुआ करें",
      none: "अभी कोई इन-ऐप सूचना नहीं है.",
    },
    updates: {
      heading: "ऐप अपडेट",
      channel: "अपडेट चैनल",
      stable: "स्थिर अपडेट",
      early: "अर्ली एक्सेस अपडेट",
      note: "अनिवार्य अपडेट पुरानी ऐप को अपडेट तक रोकते हैं. वैकल्पिक अपडेट में बाद में बटन होता है.",
    },
    offline: {
      heading: "ऑफलाइन मोड",
      cachedScreens: (count) => `${count} मुख्य स्क्रीन कैश की गईं`,
      prepared:
        "पहली बार खोलने के बाद स्कैनर, फाइलें, टूल्स, हाल के दस्तावेज और सेटिंग्स तैयार हो जाते हैं.",
      enabled: "ऑफलाइन समर्थन चालू है",
      unavailable: "ऑफलाइन समर्थन उपलब्ध नहीं",
      reconnect: "नेटवर्क वापस आने पर सर्वर और एडमिन कार्य अपने आप फिर जुड़ते हैं.",
      refresh: "ऑफलाइन रीफ्रेश करें",
      refreshing: "ऑफलाइन फाइलें रीफ्रेश हो रही हैं",
      unsupported: "इस ब्राउज़र में ऑफलाइन मोड उपलब्ध नहीं है",
    },
    backup: {
      heading: "बैकअप",
      detail: "पूरी लाइब्रेरी को एक फाइल में निर्यात करें और दूसरे डिवाइस पर वापस लाएं.",
      export: "बैकअप निर्यात करें",
      restore: "बैकअप पुनर्स्थापित करें",
      downloaded: "बैकअप डाउनलोड हुआ",
      restored: (count) => `${count} दस्तावेज पुनर्स्थापित हुए`,
      invalid: "यह SapScanner बैकअप फाइल नहीं है",
    },
    privacy: {
      heading: "गोपनीयता",
      detail:
        "स्कैन, OCR और PDF बनाना आपके ब्राउज़र में होता है. अनुमति मिलने के बाद ही पुश सदस्यता सेव होती है.",
    },
  },
  zh: {
    title: "设置",
    subtitle: "语言、通知、更新、备份和隐私",
    nav: {
      home: "首页",
      recent: "最近",
      compress: "压缩",
      files: "文件",
      tools: "工具",
      settings: "设置",
    },
    common: {
      account: "账户",
      admin: "管理",
      cancel: "取消",
      signIn: "登录",
      signOut: "退出",
      documents: "文档",
      pages: "页面",
      scan: "扫描",
    },
    stats: { documents: "文档", pages: "页面", inBin: "回收站" },
    account: {
      heading: "账户",
      signedInAs: "当前登录",
      plan: "套餐",
      ads: "广告",
      adsRemoved: "已移除",
      freePlanSupported: "免费套餐含广告",
      managePlan: "管理套餐",
      signInMessage: "使用邮箱、手机号或 Google 登录，让账户为高级工具做好准备。",
    },
    language: {
      heading: "语言和地区",
      displayLanguage: "显示语言",
      region: "地区",
      dateFormat: "日期格式",
      useDeviceRegion: "使用设备地区",
      useDeviceFormat: "使用设备格式",
      regions: {
        US: "美国",
        GB: "英国",
        UG: "乌干达",
        KE: "肯尼亚",
        NG: "尼日利亚",
        IN: "印度",
        AE: "阿拉伯联合酋长国",
      },
    },
    notifications: {
      heading: "通知",
      inApp: "应用内通知",
      inAppDetail: "在 SapScanner 内显示产品消息和管理员通知。",
      push: "推送通知",
      pushDetail: "即使应用关闭，也能收到重要消息。",
      enabled: "推送通知已启用",
      enableFailed: "无法启用推送通知",
      unread: (count) => `${count} 条未读应用内通知`,
      markRead: "标为已读",
      none: "暂无应用内通知。",
    },
    updates: {
      heading: "应用更新",
      channel: "更新频道",
      stable: "稳定版更新",
      early: "提前体验更新",
      note: "强制更新会阻止旧版应用继续使用。可选更新会显示稍后按钮。",
    },
    offline: {
      heading: "离线模式",
      cachedScreens: (count) => `已缓存 ${count} 个核心页面`,
      prepared: "首次启动后会准备扫描器、文件、工具、最近文档和设置。",
      enabled: "离线支持已启用",
      unavailable: "离线支持不可用",
      reconnect: "网络恢复后，服务器任务和管理操作会自动重新连接。",
      refresh: "刷新离线内容",
      refreshing: "正在刷新离线文件",
      unsupported: "此浏览器不支持离线模式",
    },
    backup: {
      heading: "备份",
      detail: "将整个资料库导出为一个文件，然后在另一台设备上恢复。",
      export: "导出备份",
      restore: "恢复备份",
      downloaded: "备份已下载",
      restored: (count) => `已恢复 ${count} 个文档`,
      invalid: "这不是 SapScanner 备份文件",
    },
    privacy: {
      heading: "隐私",
      detail: "扫描、OCR 和 PDF 生成都在浏览器内完成。只有获得许可后才会保存推送订阅。",
    },
  },
  sw: {
    title: "Mipangilio",
    subtitle: "Lugha, arifa, masasisho, hifadhi nakala na faragha",
    nav: {
      home: "Nyumbani",
      recent: "Karibuni",
      compress: "Bana",
      files: "Faili",
      tools: "Zana",
      settings: "Mipangilio",
    },
    common: {
      account: "Akaunti",
      admin: "Msimamizi",
      cancel: "Ghairi",
      signIn: "Ingia",
      signOut: "Toka",
      documents: "Nyaraka",
      pages: "Kurasa",
      scan: "Skani",
    },
    stats: { documents: "Nyaraka", pages: "Kurasa", inBin: "Kwenye pipa" },
    account: {
      heading: "Akaunti",
      signedInAs: "Umeingia kama",
      plan: "Kifurushi",
      ads: "Matangazo",
      adsRemoved: "Yameondolewa",
      freePlanSupported: "Kifurushi cha bure kina matangazo",
      managePlan: "Dhibiti kifurushi",
      signInMessage:
        "Ingia kwa barua pepe, simu au Google ili akaunti yako iwe tayari kwa zana za kulipia.",
    },
    language: {
      heading: "Lugha na eneo",
      displayLanguage: "Lugha ya kuonyesha",
      region: "Eneo",
      dateFormat: "Muundo wa tarehe",
      useDeviceRegion: "Tumia eneo la kifaa",
      useDeviceFormat: "Tumia muundo wa kifaa",
      regions: {
        US: "Marekani",
        GB: "Uingereza",
        UG: "Uganda",
        KE: "Kenya",
        NG: "Nigeria",
        IN: "India",
        AE: "Falme za Kiarabu",
      },
    },
    notifications: {
      heading: "Arifa",
      inApp: "Arifa ndani ya programu",
      inAppDetail: "Onyesha ujumbe wa bidhaa na taarifa za msimamizi ndani ya SapScanner.",
      push: "Arifa za push",
      pushDetail: "Pokea ujumbe muhimu hata programu ikiwa imefungwa.",
      enabled: "Arifa za push zimewashwa",
      enableFailed: "Imeshindikana kuwasha arifa za push",
      unread: (count) => `Arifa ${count} ambazo hazijasomwa ndani ya programu`,
      markRead: "Weka zimesomwa",
      none: "Hakuna arifa ndani ya programu bado.",
    },
    updates: {
      heading: "Masasisho ya programu",
      channel: "Njia ya masasisho",
      stable: "Masasisho thabiti",
      early: "Masasisho ya mapema",
      note: "Masasisho ya lazima huzuia programu ya zamani hadi isasishwe. Masasisho ya hiari yana kitufe cha Baadaye.",
    },
    offline: {
      heading: "Hali ya nje ya mtandao",
      cachedScreens: (count) => `Skrini kuu ${count} zimehifadhiwa`,
      prepared:
        "Skana, faili, zana, nyaraka za karibuni na mipangilio huandaliwa baada ya kufungua mara ya kwanza.",
      enabled: "Usaidizi wa nje ya mtandao umewashwa",
      unavailable: "Usaidizi wa nje ya mtandao haupatikani",
      reconnect: "Kazi za seva na msimamizi hujiunganisha tena mtandao ukirudi.",
      refresh: "Onyesha upya nje ya mtandao",
      refreshing: "Faili za nje ya mtandao zinaonyeshwa upya",
      unsupported: "Hali ya nje ya mtandao haipatikani kwenye kivinjari hiki",
    },
    backup: {
      heading: "Hifadhi nakala",
      detail: "Hamisha maktaba yako yote kama faili moja, kisha irejeshe kwenye kifaa kingine.",
      export: "Hamisha nakala",
      restore: "Rejesha nakala",
      downloaded: "Nakala imepakuliwa",
      restored: (count) => `Nyaraka ${count} zimerejeshwa`,
      invalid: "Faili hilo si nakala ya SapScanner",
    },
    privacy: {
      heading: "Faragha",
      detail:
        "Skani, OCR na utengenezaji wa PDF hufanyika ndani ya kivinjari. Usajili wa push huhifadhiwa tu baada ya ruhusa.",
    },
  },
};
