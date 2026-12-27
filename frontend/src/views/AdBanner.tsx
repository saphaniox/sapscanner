import { BadgeInfo, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  fetchMonetizationConfig,
  getAdConsent,
  hasNativeAdMobBridge,
  setAdConsent,
  shouldShowAds,
  type AdConsent,
  type AdPlacement,
  type MonetizationConfig,
} from "@/controllers/ads";
import { useAuth } from "@/contexts/AuthContext";

export function AdBanner({ placement }: { placement: AdPlacement }) {
  const { user } = useAuth();
  const [config, setConfig] = useState<MonetizationConfig | null>(null);
  const [consent, setConsent] = useState<AdConsent>(() => getAdConsent());

  useEffect(() => {
    let mounted = true;
    fetchMonetizationConfig()
      .then((next) => {
        if (mounted) setConfig(next);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  // No ad SDK is integrated yet; do not display consent or placeholder ads.
  if (!hasNativeAdMobBridge()) return null;
  if (!shouldShowAds(user, config)) return null;
  if (!config?.placements.some((item) => item.id === placement)) return null;
  if (consent === "declined") return null;

  if (config.consentRequired && consent === "unknown") {
    return (
      <section className="panel my-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <ShieldCheck className="size-5 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Ads on the Free plan</p>
          <p className="mt-1 text-xs text-muted-foreground">
            SapScanner can show clearly labeled, non-personalized ads away from scan and delete
            actions. Premium plans remove ads.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              setAdConsent("accepted");
              setConsent("accepted");
            }}
          >
            Allow ads
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setAdConsent("declined");
              setConsent("declined");
            }}
          >
            Not now
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="my-5 rounded-lg border border-dashed border-border bg-secondary/35 p-4 text-center"
      aria-label="Advertisement"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Advertisement
      </p>
      <div className="mt-2 flex min-h-20 items-center justify-center gap-2 text-xs text-muted-foreground">
        <BadgeInfo className="size-4" />
        {config.testMode
          ? "AdMob test banner placement"
          : hasNativeAdMobBridge()
            ? "Native AdMob banner placement"
            : "AdMob is configured for native builds; web preview shows this non-clickable placeholder."}
      </div>
    </section>
  );
}
