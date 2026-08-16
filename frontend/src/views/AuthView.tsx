import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Mail, Phone, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { MobileShell } from "@/views/MobileShell";

type AuthMode = "signin" | "email" | "phone";

type GoogleCredentialResponse = {
  credential: string;
};

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: { theme: "outline"; size: "large"; width: string; text: "continue_with" },
      ) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

export function AuthView() {
  const auth = useAuth();
  const googleRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const finish = useCallback((message: string) => {
    toast.success(message);
    window.location.assign("/account");
  }, []);

  const handleGoogle = useCallback(
    async (credential: string) => {
      setBusy(true);
      try {
        await auth.signInGoogle(credential);
        finish("Signed in with Google");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Google sign-in failed");
      } finally {
        setBusy(false);
      }
    },
    [auth, finish],
  );

  useEffect(() => {
    if (!auth.config?.googleClientId || !googleRef.current) return;
    let cancelled = false;

    loadGoogleIdentity().then(() => {
      if (cancelled || !window.google || !googleRef.current || !auth.config?.googleClientId) return;
      googleRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: auth.config.googleClientId,
        callback: (response) => void handleGoogle(response.credential),
      });
      window.google.accounts.id.renderButton(googleRef.current, {
        theme: "outline",
        size: "large",
        width: "320",
        text: "continue_with",
      });
    });

    return () => {
      cancelled = true;
    };
  }, [auth.config?.googleClientId, handleGoogle]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        await auth.signIn({ identifier, password });
        finish("Welcome back");
      }
      if (mode === "email") {
        await auth.signUpEmail({ name, email, password });
        finish("Account created");
      }
      if (mode === "phone") {
        await auth.signUpPhone({ name, phone, password });
        finish("Account created");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  if (auth.user) {
    return (
      <MobileShell title="Account" subtitle="You are signed in to SapScanner">
        <section className="panel p-5">
          <p className="text-sm text-muted-foreground">Current account</p>
          <p className="mt-1 text-lg font-semibold">{auth.user.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {auth.user.email || auth.user.phone}
          </p>
          <Button asChild className="mt-4">
            <a href="/account">Manage account</a>
          </Button>
        </section>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="Sign in" subtitle="Create an account before premium packages launch">
      <section className="panel p-5">
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary p-1">
          {[
            { id: "signin", label: "Sign in" },
            { id: "email", label: "Email" },
            { id: "phone", label: "Phone" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id as AuthMode)}
              className={`rounded-md px-3 py-2 text-xs font-medium ${
                mode === item.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form className="mt-5 space-y-4" onSubmit={submit}>
          {mode !== "signin" ? (
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
          ) : null}

          {mode === "signin" ? (
            <div className="space-y-1.5">
              <Label htmlFor="identifier">Email or phone</Label>
              <Input
                id="identifier"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
              />
            </div>
          ) : null}

          {mode === "email" ? (
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </div>
          ) : null}

          {mode === "phone" ? (
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone number</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+256700000000"
                autoComplete="tel"
              />
              <p className="text-xs text-muted-foreground">{auth.config?.phoneFormat}</p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
            />
            {mode !== "signin" ? (
              <p className="text-xs text-muted-foreground">
                Use at least {auth.config?.minimumPasswordLength ?? 8} characters.
              </p>
            ) : null}
          </div>

          <Button className="w-full" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : mode === "phone" ? <Phone className="size-4" /> : <Mail className="size-4" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <div className="mt-5 border-t border-border pt-5">
          {auth.config?.methods.google ? (
            <div ref={googleRef} className="flex justify-center" />
          ) : (
            <p className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
              Google sign-in is ready in the app, but the server needs `GOOGLE_CLIENT_ID` before it
              can be enabled safely.
            </p>
          )}
        </div>
      </section>

      <section className="panel mt-4 flex items-start gap-3 p-4">
        <ShieldCheck className="mt-0.5 size-5 text-primary" />
        <p className="text-sm text-muted-foreground">
          Passwords are hashed on the server. Premium checkout is not enabled yet, so new accounts
          start on the Free plan.
        </p>
      </section>
    </MobileShell>
  );
}

function loadGoogleIdentity() {
  if (window.google) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Google sign-in failed to load")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google sign-in failed to load"));
    document.head.appendChild(script);
  });
}
