import { RefreshCw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  activateWaitingServiceWorker,
  dismissUpdate,
  fetchUpdatePolicy,
  shouldShowUpdate,
  type UpdatePolicy,
} from "@/controllers/appUpdates";

export function AppUpdateNotice() {
  const [policy, setPolicy] = useState<UpdatePolicy | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchUpdatePolicy().then((next) => {
      if (alive && next && shouldShowUpdate(next)) setPolicy(next);
    });

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.getRegistration().then((registration) => {
        if (!registration) return;
        registration.addEventListener("updatefound", () => {
          void fetchUpdatePolicy().then((next) => {
            if (alive && next) setPolicy(next);
          });
        });
      });
    }

    return () => {
      alive = false;
    };
  }, []);

  if (!policy) return null;

  const required = policy.mode === "required";

  return (
    <div className="fixed inset-x-0 bottom-20 z-50 mx-auto max-w-4xl px-4">
      <div className="rounded-lg border border-border bg-card p-4 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <RefreshCw className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{policy.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{policy.message}</p>
            <p className="mt-1 text-xs text-muted-foreground">Version {policy.version}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void activateWaitingServiceWorker()}>
                Update now
              </Button>
              {!required ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    dismissUpdate(policy.version);
                    setPolicy(null);
                  }}
                >
                  Later
                </Button>
              ) : null}
            </div>
          </div>
          {!required ? (
            <button
              aria-label="Dismiss update"
              className="rounded-md p-1 text-muted-foreground hover:bg-secondary"
              onClick={() => {
                dismissUpdate(policy.version);
                setPolicy(null);
              }}
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
