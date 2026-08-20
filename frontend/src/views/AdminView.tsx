import { Link } from "@tanstack/react-router";
import { BellRing, RefreshCw, Send, ShieldAlert, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { addInAppNotification } from "@/controllers/notifications";
import { useAuth } from "@/contexts/AuthContext";
import { MobileShell } from "@/views/MobileShell";

type AdminSummary = {
  notificationCount: number;
  subscriptionCount: number;
  updatePolicy: {
    mode: "optional" | "required";
    version: string;
    title: string;
    message: string;
  };
  push: {
    configured: boolean;
  };
};

const API_BASE = import.meta.env["VITE_API_BASE_URL"] ?? "http://127.0.0.1:4000";

export function AdminView() {
  const auth = useAuth();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [updateMode, setUpdateMode] = useState<"optional" | "required">("optional");
  const [version, setVersion] = useState("1.0.0");
  const [updateTitle, setUpdateTitle] = useState("SapScanner update available");
  const [updateMessage, setUpdateMessage] = useState(
    "A new version is ready with the latest fixes and improvements.",
  );
  const [noticeTitle, setNoticeTitle] = useState("SapScanner");
  const [noticeBody, setNoticeBody] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (auth.token && auth.user?.role === "admin") {
      void refresh().catch((error) => {
        toast.error(error instanceof Error ? error.message : "Could not load admin dashboard");
      });
    }
  }, [auth.token, auth.user?.role]);

  async function refresh() {
    const response = await adminFetch("/api/admin/summary");
    if (!response.ok) throw new Error("Could not load admin summary");
    const payload = (await response.json()) as {
      data: {
        notifications: unknown[];
        subscriptionCount: number;
        updatePolicy: AdminSummary["updatePolicy"];
        push: AdminSummary["push"];
      };
    };
    setSummary({
      notificationCount: payload.data.notifications.length,
      subscriptionCount: payload.data.subscriptionCount,
      updatePolicy: payload.data.updatePolicy,
      push: payload.data.push,
    });
    setUpdateMode(payload.data.updatePolicy.mode);
    setVersion(payload.data.updatePolicy.version);
    setUpdateTitle(payload.data.updatePolicy.title);
    setUpdateMessage(payload.data.updatePolicy.message);
  }

  async function saveUpdatePolicy() {
    setBusy(true);
    try {
      const response = await adminFetch("/api/admin/update-policy", {
        method: "PUT",
        body: JSON.stringify({
          mode: updateMode,
          version,
          title: updateTitle,
          message: updateMessage,
        }),
      });
      if (!response.ok) throw new Error("Could not save update policy");
      toast.success(
        updateMode === "required" ? "Required update enabled" : "Optional update enabled",
      );
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save update policy");
    } finally {
      setBusy(false);
    }
  }

  async function publishNotification() {
    if (!noticeBody.trim()) {
      toast.error("Write a notification message first");
      return;
    }

    setBusy(true);
    try {
      const response = await adminFetch("/api/admin/notifications", {
        method: "POST",
        body: JSON.stringify({ title: noticeTitle, body: noticeBody, audience: "all" }),
      });
      if (!response.ok) throw new Error("Could not publish notification");
      addInAppNotification(noticeTitle, noticeBody);
      setNoticeBody("");
      toast.success("Notification published");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not publish notification");
    } finally {
      setBusy(false);
    }
  }

  async function adminFetch(path: string, init: RequestInit = {}) {
    if (!auth.token) throw new Error("Sign in again to continue");

    const headers = new Headers(init.headers);
    if (init.body && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    headers.set("authorization", `Bearer ${auth.token}`);

    return fetch(`${API_BASE}${path}`, { ...init, headers });
  }

  if (auth.loading) {
    return (
      <MobileShell title="Admin Dashboard" subtitle="Checking secure access">
        <section className="panel p-5 text-sm text-muted-foreground">
          Checking your account...
        </section>
      </MobileShell>
    );
  }

  if (!auth.user) {
    return (
      <MobileShell title="Admin Dashboard" subtitle="Secure access required">
        <section className="panel space-y-4 p-5">
          <div>
            <p className="text-lg font-semibold">Sign in required</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Only SapScanner administrators can open this dashboard.
            </p>
          </div>
          <Button asChild>
            <Link to="/auth">Sign in</Link>
          </Button>
        </section>
      </MobileShell>
    );
  }

  if (auth.user.role !== "admin") {
    return (
      <MobileShell title="Admin Dashboard" subtitle="Secure access required">
        <section className="panel space-y-2 p-5">
          <p className="text-lg font-semibold">Access restricted</p>
          <p className="text-sm text-muted-foreground">
            This area is only available to approved SapScanner administrators.
          </p>
        </section>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="Admin Dashboard" subtitle="Notifications, update policy and app operations">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric
          icon={BellRing}
          label="Notifications"
          value={summary?.notificationCount ?? 0}
          detail="recently published"
        />
        <Metric
          icon={Users}
          label="Push subscribers"
          value={summary?.subscriptionCount ?? 0}
          detail={summary?.push.configured ? "push configured" : "VAPID key needed"}
        />
        <Metric
          icon={ShieldAlert}
          label="Update mode"
          value={summary?.updatePolicy.mode ?? "optional"}
          detail={`version ${summary?.updatePolicy.version ?? version}`}
        />
      </div>

      <section className="panel mt-5 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <RefreshCw className="size-4 text-primary" /> App update notification
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="update-mode">Policy</Label>
            <Select
              value={updateMode}
              onValueChange={(value) => setUpdateMode(value as typeof updateMode)}
            >
              <SelectTrigger id="update-mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="optional">Optional - show Later button</SelectItem>
                <SelectItem value="required">Required - force update</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="version">Version</Label>
            <Input
              id="version"
              value={version}
              onChange={(event) => setVersion(event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="update-title">Title</Label>
          <Input
            id="update-title"
            value={updateTitle}
            onChange={(event) => setUpdateTitle(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="update-message">Message</Label>
          <Textarea
            id="update-message"
            rows={3}
            value={updateMessage}
            onChange={(event) => setUpdateMessage(event.target.value)}
          />
        </div>
        <Button onClick={saveUpdatePolicy} disabled={busy}>
          Save update policy
        </Button>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Send className="size-4 text-primary" /> In-app notification
        </h2>
        <div className="space-y-1.5">
          <Label htmlFor="notice-title">Title</Label>
          <Input
            id="notice-title"
            value={noticeTitle}
            onChange={(event) => setNoticeTitle(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="notice-body">Message</Label>
          <Textarea
            id="notice-body"
            rows={4}
            placeholder="Tell users what changed or what action to take."
            value={noticeBody}
            onChange={(event) => setNoticeBody(event.target.value)}
          />
        </div>
        <Button onClick={publishNotification} disabled={busy}>
          Publish notification
        </Button>
      </section>
    </MobileShell>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof BellRing;
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        <p className="text-xs font-medium uppercase tracking-wide">{label}</p>
      </div>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}
