import { Link, useRouterState } from "@tanstack/react-router";
import { Clock, Files, FileArchive, Grid2x2, Home, ScanLine, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/controllers/settings";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "home", icon: Home },
  { to: "/recent", label: "recent", icon: Clock },
  { to: "/compress", label: "compress", icon: FileArchive },
  { to: "/files", label: "files", icon: Files },
  { to: "/tools", label: "tools", icon: Grid2x2 },
  { to: "/settings", label: "settings", icon: Settings },
] as const;

/** Shared chrome for every screen: sticky title bar plus the bottom tab bar. */
export function MobileShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string | undefined;
  action?: ReactNode | undefined;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { copy } = useI18n();

  return (
    <div className="min-h-screen bg-background pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="steel-gradient flex size-8 items-center justify-center rounded-lg text-surface-dark-foreground">
                <ScanLine className="size-4" />
              </span>
              <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
            </div>
            {subtitle ? <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-5">{children}</main>

      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="mx-auto flex max-w-4xl">
          {TABS.map((tab) => {
            const active = tab.to === "/" ? pathname === "/" : pathname.startsWith(tab.to);
            return (
              <li key={tab.to} className="flex-1">
                <Link
                  to={tab.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <tab.icon className="size-5" />
                  {copy.nav[tab.label]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
