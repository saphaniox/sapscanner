const TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713";
const TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";

export function getMonetizationConfig() {
  const production = process.env["NODE_ENV"] === "production";
  const enabled = process.env["ADMOB_ENABLED"] === "true";
  const testMode = !production || process.env["ADMOB_USE_TEST_ADS"] === "true";

  return {
    provider: "admob",
    enabled: enabled || testMode,
    testMode,
    nativeBridgeRequired: true,
    premiumRemovesAds: true,
    consentRequired: true,
    nonPersonalizedDefault: true,
    appId: testMode ? TEST_APP_ID : process.env["ADMOB_APP_ID"] ?? "",
    units: {
      banner: testMode ? TEST_BANNER_ID : process.env["ADMOB_BANNER_UNIT_ID"] ?? "",
      interstitial: process.env["ADMOB_INTERSTITIAL_UNIT_ID"] ?? "",
      rewarded: process.env["ADMOB_REWARDED_UNIT_ID"] ?? "",
    },
    placements: [
      {
        id: "home-feed",
        type: "banner",
        screen: "Home",
        policy: "Labeled, separated from navigation and primary actions.",
      },
      {
        id: "tools-feed",
        type: "banner",
        screen: "Tools",
        policy: "Shown between content sections only, never inside tool dialogs.",
      },
    ],
  };
}
