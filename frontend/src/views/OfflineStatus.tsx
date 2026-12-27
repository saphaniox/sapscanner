import { CheckCircle2, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { registerOfflineSupport } from "@/controllers/offline";

export function OfflineStatus() {
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | null = null;
    let readyTimer: number | null = null;

    const syncNetworkState = () => setOnline(navigator.onLine);
    const markReady = () => {
      setReady(true);
      if (readyTimer) window.clearTimeout(readyTimer);
      readyTimer = window.setTimeout(() => setReady(false), 4500);
    };

    syncNetworkState();
    window.addEventListener("online", syncNetworkState);
    window.addEventListener("offline", syncNetworkState);

    registerOfflineSupport({
      onReady: markReady,
    }).then((dispose) => {
      if (disposed) {
        dispose?.();
        return;
      }
      cleanup = dispose;
    });

    return () => {
      disposed = true;
      cleanup?.();
      if (readyTimer) window.clearTimeout(readyTimer);
      window.removeEventListener("online", syncNetworkState);
      window.removeEventListener("offline", syncNetworkState);
    };
  }, []);

  if (online && !ready) return null;

  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-[70] flex justify-center">
      <div
        className={`flex max-w-[min(92vw,520px)] items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium shadow-float backdrop-blur ${
          online
            ? "border-primary/35 bg-primary/15 text-foreground"
            : "border-amber-400/40 bg-amber-500/15 text-foreground"
        }`}
      >
        {online ? (
          <CheckCircle2 className="size-4 text-primary" />
        ) : (
          <WifiOff className="size-4 text-amber-300" />
        )}
        <span>
          {online
            ? "Core screens cached. Tools become available offline after first use."
            : "Offline mode: cached screens and local documents are available"}
        </span>
      </div>
    </div>
  );
}
