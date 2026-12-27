import { CheckCircle2, CreditCard, LogOut, ShieldCheck, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { MobileShell } from "@/views/MobileShell";

export function AccountView() {
  const auth = useAuth();

  if (auth.loading) {
    return (
      <MobileShell title="Account" subtitle="Loading your SapScanner profile">
        <div className="panel h-28 animate-pulse bg-secondary/40" />
      </MobileShell>
    );
  }

  if (!auth.user) {
    return (
      <MobileShell title="Account" subtitle="Sign in to manage your SapScanner profile">
        <section className="panel p-5">
          <UserCircle className="size-8 text-primary" />
          <p className="mt-3 text-sm font-medium">No account signed in</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create an account with email, phone number or Google to keep your documents and plan
            ready.
          </p>
          <Button asChild className="mt-4">
            <a href="/auth">Sign in or create account</a>
          </Button>
        </section>
      </MobileShell>
    );
  }

  const activePlan = auth.plans.find((plan) => plan.id === auth.user?.plan);

  return (
    <MobileShell
      title="Account"
      subtitle="Profile, login methods and plan details"
      action={
        <Button size="sm" variant="secondary" onClick={auth.signOut}>
          <LogOut className="size-4" /> Sign out
        </Button>
      }
    >
      <section className="panel p-5">
        <div className="flex items-center gap-3">
          {auth.user.avatarUrl ? (
            <img src={auth.user.avatarUrl} alt="" className="size-12 rounded-full object-cover" />
          ) : (
            <span className="steel-gradient flex size-12 items-center justify-center rounded-full text-surface-dark-foreground">
              <UserCircle className="size-6" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{auth.user.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {auth.user.email || auth.user.phone}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Current plan</p>
            <p className="mt-1 text-sm font-semibold">{activePlan?.name ?? auth.user.plan}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Login methods</p>
            <p className="mt-1 text-sm font-semibold">{auth.user.providers.join(", ")}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Ads</p>
            <p className="mt-1 text-sm font-semibold">
              {auth.isPremium ? "Removed" : "Free plan supported"}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <CreditCard className="size-4" /> Premium packages
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {auth.plans.map((plan) => (
            <div key={plan.id} className="panel flex flex-col p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{plan.name}</p>
                {plan.id === auth.user?.plan ? (
                  <span className="rounded-full bg-primary/15 px-2 py-1 text-[11px] font-medium text-primary">
                    Active
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-2xl font-semibold">
                {plan.price === 0 ? "Free" : `$${plan.price}`}
                {plan.price > 0 ? (
                  <span className="text-xs font-normal text-muted-foreground">
                    /{plan.interval}
                  </span>
                ) : null}
              </p>
              <ul className="mt-3 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 size-3.5 text-primary" /> {feature}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-4"
                variant={plan.id === auth.user?.plan ? "secondary" : "default"}
                disabled
              >
                {plan.id === auth.user?.plan ? "Current plan" : "Purchases unavailable"}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel mt-5 flex items-start gap-3 p-4">
        <ShieldCheck className="mt-0.5 size-5 text-primary" />
        <p className="text-sm text-muted-foreground">
          Payments are intentionally not active yet. When you add checkout, keep plan changes
          server-side and verify payment webhooks before upgrading a user.
        </p>
      </section>
    </MobileShell>
  );
}
