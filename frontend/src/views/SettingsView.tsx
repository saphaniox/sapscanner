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
import { updateSettings, useI18n } from "@/controllers/settings";
import { useLibrary } from "@/controllers/library";
import { useAuth } from "@/contexts/AuthContext";
import { exportBackup, importBackup } from "@/models/document";
import { LANGUAGES, type AppSettings } from "@/models/settings";
import { MobileShell } from "@/views/MobileShell";

const REGIONS = [
  { value: "system" },
  { value: "US" },
  { value: "GB" },
  { value: "UG" },
  { value: "KE" },
  { value: "NG" },
  { value: "IN" },
  { value: "AE" },
];

const DATE_FORMATS = [
  { value: "system" },
  { value: "dd-mm-yyyy" },
  { value: "mm-dd-yyyy" },
  { value: "yyyy-mm-dd" },
];

export function SettingsView() {
  const lib = useLibrary();
  const auth = useAuth();
  const { settings, copy } = useI18n();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineSupported] = useState(() => supportsOfflineApp());
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const pages = lib.docs.reduce((sum, doc) => sum + doc.pages.length, 0);
  const activePlan = auth.plans.find((plan) => plan.id === auth.user?.plan);
  const isAdmin = auth.user?.role === "admin";

  useEffect(() => {
    setNotifications(listInAppNotifications());
  }, [settings]);

  function patch(next: Partial<AppSettings>) {
    updateSettings(next);
  }

  async function enablePush() {
    setPushBusy(true);
    try {
      await enablePushNotifications();
      patch({ pushNotifications: true });
      toast.success(copy.notifications.enabled);
    } catch (error) {
      patch({ pushNotifications: false });
      toast.error(error instanceof Error ? error.message : copy.notifications.enableFailed);
    } finally {
      setPushBusy(false);
    }
  }

  async function refreshOfflineFiles() {
    setOfflineBusy(true);
    try {
      const started = await warmOfflineCache();
      if (started) {
        toast.success(copy.offline.refreshing);
      } else {
        toast.error(copy.offline.unsupported);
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
              <UserCircle className="size-4" /> {copy.common.account}
            </a>
          </Button>
          {isAdmin ? (
            <Button asChild size="sm" variant="secondary">
              <Link to="/admin">
                <LayoutDashboard className="size-4" /> {copy.common.admin}
              </Link>
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: copy.stats.documents, value: lib.docs.length },
          { label: copy.stats.pages, value: pages },
          { label: copy.stats.inBin, value: lib.trash.length },
        ].map((stat) => (
          <div key={stat.label} className="panel p-4 text-center">
            <p className="text-2xl font-semibold">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <section className="panel mt-5 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <UserCircle className="size-4 text-primary" /> {copy.account.heading}
        </h2>
        {auth.user ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">{copy.account.signedInAs}</p>
                <p className="mt-1 truncate text-sm font-semibold">{auth.user.name}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">{copy.account.plan}</p>
                <p className="mt-1 text-sm font-semibold">{activePlan?.name ?? auth.user.plan}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">{copy.account.ads}</p>
                <p className="mt-1 text-sm font-semibold">
                  {auth.isPremium ? copy.account.adsRemoved : copy.account.freePlanSupported}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="secondary">
                <a href="/account">
                  <CreditCard className="size-4" /> {copy.account.managePlan}
                </a>
              </Button>
              <Button size="sm" variant="ghost" onClick={auth.signOut}>
                <LogOut className="size-4" /> {copy.common.signOut}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              {copy.account.signInMessage}
            </p>
            <Button asChild size="sm">
              <a href="/auth">{copy.common.signIn}</a>
            </Button>
          </div>
        )}
      </section>

      <section className="panel mt-5 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Globe2 className="size-4 text-primary" /> {copy.language.heading}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="language">{copy.language.displayLanguage}</Label>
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
            <Label htmlFor="region">{copy.language.region}</Label>
            <Select value={settings.region} onValueChange={(region) => patch({ region })}>
              <SelectTrigger id="region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((region) => (
                  <SelectItem key={region.value} value={region.value}>
                    {region.value === "system"
                      ? copy.language.useDeviceRegion
                      : copy.language.regions[region.value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="date-format">{copy.language.dateFormat}</Label>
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
                    {format.value === "system"
                      ? copy.language.useDeviceFormat
                      : format.value.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Bell className="size-4 text-primary" /> {copy.notifications.heading}
        </h2>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <div>
            <p className="text-sm font-medium">{copy.notifications.inApp}</p>
            <p className="text-xs text-muted-foreground">{copy.notifications.inAppDetail}</p>
          </div>
          <Switch
            checked={settings.inAppNotifications}
            onCheckedChange={(enabled) => patch({ inAppNotifications: enabled })}
          />
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <div>
            <p className="text-sm font-medium">{copy.notifications.push}</p>
            <p className="text-xs text-muted-foreground">{copy.notifications.pushDetail}</p>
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
              {copy.notifications.unread(notifications.filter((item) => !item.read).length)}
            </p>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setNotifications(markAllNotificationsRead())}
            >
              {copy.notifications.markRead}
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
            <p className="mt-2 text-xs text-muted-foreground">{copy.notifications.none}</p>
          )}
        </div>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <RefreshCw className="size-4 text-primary" /> {copy.updates.heading}
        </h2>
        <div className="space-y-1.5">
          <Label htmlFor="updates">{copy.updates.channel}</Label>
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
              <SelectItem value="stable">{copy.updates.stable}</SelectItem>
              <SelectItem value="early">{copy.updates.early}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">{copy.updates.note}</p>
      </section>

      <section className="panel mt-4 space-y-4 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <HardDriveDownload className="size-4 text-primary" /> {copy.offline.heading}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border p-3">
            <p className="text-sm font-medium">
              {copy.offline.cachedScreens(OFFLINE_ROUTES.length)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{copy.offline.prepared}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-sm font-medium">
              {offlineSupported ? copy.offline.enabled : copy.offline.unavailable}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{copy.offline.reconnect}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          disabled={!offlineSupported || offlineBusy}
          onClick={() => void refreshOfflineFiles()}
        >
          <RefreshCw className={`size-4 ${offlineBusy ? "animate-spin" : ""}`} />{" "}
          {copy.offline.refresh}
        </Button>
      </section>

      <section className="panel mt-4 space-y-3 p-4">
        <h2 className="text-sm font-semibold">{copy.backup.heading}</h2>
        <p className="text-xs text-muted-foreground">{copy.backup.detail}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={async () => {
              downloadJson(await exportBackup(), "sapscanner-backup");
              toast.success(copy.backup.downloaded);
            }}
          >
            <Download className="size-4" /> {copy.backup.export}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> {copy.backup.restore}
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
                toast.success(copy.backup.restored(count));
              } catch {
                toast.error(copy.backup.invalid);
              }
            }}
          />
        </div>
      </section>

      <section className="panel mt-4 flex items-start gap-3 p-4">
        <ShieldCheck className="mt-0.5 size-5 text-primary" />
        <div>
          <p className="text-sm font-semibold">{copy.privacy.heading}</p>
          <p className="mt-1 text-xs text-muted-foreground">{copy.privacy.detail}</p>
        </div>
      </section>
    </MobileShell>
  );
}
