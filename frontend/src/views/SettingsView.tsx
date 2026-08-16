import { Link } from "@tanstack/react-router";
import {
  Bell,
  CreditCard,
  Download,
  Globe2,
  HardDriveDownload,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  enablePushNotifications,
  listInAppNotifications,
  markAllNotificationsRead,
  type InAppNotification,
} from "@/controllers/notifications";
import { OFFLINE_ROUTES, supportsOfflineApp, warmOfflineCache } from "@/controllers/offline";
import { downloadJson } from "@/controllers/pdf";
import { loadSettings, saveSettings, updateSettings } from "@/controllers/settings";
import { useLibrary } from "@/controllers/library";
import { useAuth } from "@/contexts/AuthContext";
import { exportBackup, importBackup } from "@/models/document";
import { LANGUAGES, SETTINGS_COPY, type AppSettings } from "@/models/settings";
import { MobileShell } from "@/views/MobileShell";

const REGIONS = [
  { value: "system", label: "Use device region" },
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
  { value: "UG", label: "Uganda" },
  { value: "KE", label: "Kenya" },
  { value: "NG", label: "Nigeria" },
  { value: "IN", label: "India" },
  { value: "AE", label: "United Arab Emirates" },
];

const DATE_FORMATS = [
  { value: "system", label: "Use device format" },
  { value: "dd-mm-yyyy", label: "DD-MM-YYYY" },
  { value: "mm-dd-yyyy", label: "MM-DD-YYYY" },
  { value: "yyyy-mm-dd", label: "YYYY-MM-DD" },
];

export function SettingsView() {
  const lib = useLibrary();
  const auth = useAuth();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [pushBusy, setPushBusy] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineSupported] = useState(() => supportsOfflineApp());
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const pages = lib.docs.reduce((sum, doc) => sum + doc.pages.length, 0);
  const copy = SETTINGS_COPY[settings.language];
  const activePlan = auth.plans.find((plan) => plan.id === auth.user?.plan);

  useEffect(() => {
    saveSettings(settings);
    setNotifications(listInAppNotifications());
  }, [settings]);

  function patch(next: Partial<AppSettings>) {
    setSettings(updateSettings(next));
  }

  async function enablePush() {
    setPushBusy(true);
    try {
      await enablePushNotifications();
      patch({ pushNotifications: true });
      toast.success("Push notifications are enabled");
    } catch (error) {
      patch({ pushNotifications: false });
      toast.error(error instanceof Error ? error.message : "Could not enable push notifications");
    } finally {
      setPushBusy(false);
    }
  }

  async function refreshOfflineFiles() {
    setOfflineBusy(true);
    try {
      const started = await warmOfflineCache();
      if (started) {
        toast.success("Offline files are refreshing");
      } else {
        toast.error("Offline mode is not available in this browser");
      }
    } finally {
      setOfflineBusy(false);
    }
  }

  return (
    <MobileShell
      title={copy.title}
      subtitle={copy.subtitle}
      action={
        <div className="flex gap-2">
          <Button asChild size="sm" variant="secondary">
            <a href="/account">
              <UserCircle className="size-4" /> Account
            </a>
          </Button>
          <Button asChild size="sm" variant="secondary">
            <Link to="/admin">
              <LayoutDashboard className="size-4" /> Admin
            </Link>
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Documents", value: lib.docs.length },
          { label: "Pages", value: pages },
          { label: "In bin", value: lib.trash.length },
        ].map((stat) => (
          <div key={stat.label} className="panel p-4 text-center">
            <p className="text-2xl font-semibold">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <section className="panel mt-5 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <UserCircle className="size-4 text-primary" /> Account
        </h2>
        {auth.user ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Signed in as</p>
                <p className="mt-1 truncate text-sm font-semibold">{auth.user.name}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Plan</p>
                <p className="mt-1 text-sm font-semibold">{activePlan?.name ?? auth.user.plan}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Ads</p>
                <p className="mt-1 text-sm font-semibold">
                  {auth.isPremium ? "Removed" : "Free plan supported"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="secondary">
                <a href="/account">
                  <CreditCard className="size-4" /> Manage plan
                </a>
              </Button>
              <Button size="sm" variant="ghost" onClick={auth.signOut}>
                <LogOut className="size-4" /> Sign out
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              Sign in with email, phone number or Google before premium packages launch.
            </p>
            <Button asChild size="sm">
              <a href="/auth">Sign in</a>
            </Button>
          </div>
        )}
      </section>

      <section className="panel mt-5 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Globe2 className="size-4 text-primary" /> {copy.language}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="language">Display language</Label>
            <Select
              value={settings.language}
              onValueChange={(value) => patch({ language: value as AppSettings["language"] })}
            >
              <SelectTrigger id="language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((language) => (
                  <SelectItem key={language.code} value={language.code}>
                    {language.label} - {language.nativeName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="region">Region</Label>
            <Select value={settings.region} onValueChange={(region) => patch({ region })}>
              <SelectTrigger id="region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((region) => (
                  <SelectItem key={region.value} value={region.value}>
                    {region.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="date-format">Date format</Label>
            <Select
              value={settings.dateFormat}
              onValueChange={(dateFormat) =>
                patch({ dateFormat: dateFormat as AppSettings["dateFormat"] })
              }
            >
              <SelectTrigger id="date-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DATE_FORMATS.map((format) => (
                  <SelectItem key={format.value} value={format.value}>
                    {format.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Bell className="size-4 text-primary" /> {copy.notifications}
        </h2>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <div>
            <p className="text-sm font-medium">In-app notifications</p>
            <p className="text-xs text-muted-foreground">
              Show product messages and admin notices inside SapScanner.
            </p>
          </div>
          <Switch
            checked={settings.inAppNotifications}
            onCheckedChange={(enabled) => patch({ inAppNotifications: enabled })}
          />
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <div>
            <p className="text-sm font-medium">Push notifications</p>
            <p className="text-xs text-muted-foreground">
              Receive important messages even when the app is closed.
            </p>
          </div>
          <Switch
            checked={settings.pushNotifications}
            disabled={pushBusy}
            onCheckedChange={(enabled) => {
              if (enabled) void enablePush();
              else patch({ pushNotifications: false });
            }}
          />
        </div>
        <div className="rounded-lg border border-border p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">
              {notifications.filter((item) => !item.read).length} unread in-app notification
              {notifications.filter((item) => !item.read).length === 1 ? "" : "s"}
            </p>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setNotifications(markAllNotificationsRead())}
            >
              Mark read
            </Button>
          </div>
          {notifications.length ? (
            <ul className="mt-3 space-y-2">
              {notifications.slice(0, 3).map((notification) => (
                <li key={notification.id} className="rounded-md bg-secondary/50 p-3">
                  <p className="text-sm font-medium">{notification.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{notification.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">No in-app notifications yet.</p>
          )}
        </div>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <RefreshCw className="size-4 text-primary" /> {copy.updates}
        </h2>
        <div className="space-y-1.5">
          <Label htmlFor="updates">Update channel</Label>
          <Select
            value={settings.updateChannel}
            onValueChange={(updateChannel) =>
              patch({ updateChannel: updateChannel as AppSettings["updateChannel"] })
            }
          >
            <SelectTrigger id="updates">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="stable">Stable updates</SelectItem>
              <SelectItem value="early">Early access updates</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">
          Required updates block the old app until updated. Optional updates include a Later button.
        </p>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <HardDriveDownload className="size-4 text-primary" /> Offline mode
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border p-3">
            <p className="text-sm font-medium">{OFFLINE_ROUTES.length} core screens cached</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Scanner, files, tools, recent documents and settings are prepared after first launch.
            </p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-sm font-medium">
              {offlineSupported ? "Offline support enabled" : "Offline support unavailable"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Server tasks and admin actions reconnect automatically when the network returns.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          disabled={!offlineSupported || offlineBusy}
          onClick={() => void refreshOfflineFiles()}
        >
          <RefreshCw className={`size-4 ${offlineBusy ? "animate-spin" : ""}`} /> Refresh offline
        </Button>
      </section>

      <section className="panel mt-4 space-y-3 p-4">
        <h2 className="text-sm font-semibold">{copy.backup}</h2>
        <p className="text-xs text-muted-foreground">
          Export your whole library as a single file, then restore it on another device.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={async () => {
              downloadJson(await exportBackup(), "sapscanner-backup");
              toast.success("Backup downloaded");
            }}
          >
            <Download className="size-4" /> Export backup
          </Button>
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Restore backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                const count = await importBackup(JSON.parse(await file.text()));
                await lib.refresh();
                toast.success(`Restored ${count} document${count === 1 ? "" : "s"}`);
              } catch {
                toast.error("That file is not a SapScanner backup");
              }
            }}
          />
        </div>
      </section>

      <section className="panel mt-4 flex items-start gap-3 p-4">
        <ShieldCheck className="mt-0.5 size-5 text-primary" />
        <div>
          <p className="text-sm font-semibold">{copy.privacy}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Scans, OCR and PDF generation run inside your browser. Push subscriptions are only
            saved after permission is granted.
          </p>
        </div>
      </section>
    </MobileShell>
  );
}
