import type { ReactNode } from "react";
import { MobileShell } from "@/views/MobileShell";

/** Backwards-compatible wrapper around the tabbed shell. */
export function AppShell({
  children,
  action,
  title = "SapScanner",
  subtitle,
}: {
  children: ReactNode;
  action?: ReactNode;
  title?: string;
  subtitle?: string;
}) {
  return (
    <MobileShell title={title} subtitle={subtitle} action={action}>
      {children}
    </MobileShell>
  );
}
