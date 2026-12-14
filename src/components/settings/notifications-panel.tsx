"use client";

import { useEffect, useState, useTransition } from "react";
import { BellOff, BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useInstallState } from "@/components/pwa/use-install-state";
import { IOSInstallSteps } from "@/components/pwa/ios-install-steps";
import {
  removeSubscription,
  saveSubscription,
  sendTestNotification,
  setNotificationPref,
  type PrefKey,
} from "@/app/actions/notifications";

type Prefs = Record<PrefKey, boolean>;

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function NotificationsPanel({
  vapidPublicKey,
  prefs: initialPrefs,
  partnerName,
}: {
  vapidPublicKey: string | null;
  prefs: Prefs;
  partnerName: string;
}) {
  const { ready, isIOS, isStandalone, pushSupported } = useInstallState();
  const [prefs, setPrefs] = useState(initialPrefs);
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!pushSupported) return;
    /* eslint-disable react-hooks/set-state-in-effect -- reading browser-only state once */
    setPermission(Notification.permission);
    /* eslint-enable react-hooks/set-state-in-effect */
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSubscribed(!!sub))
      .catch(() => setSubscribed(false));
  }, [pushSupported]);

  function enable() {
    // The permission prompt must come straight from this tap (iOS requires it).
    startTransition(async () => {
      try {
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result !== "granted") {
          toast.error("Notifications are blocked. Allow them for Date Ideas in your phone's settings.");
          return;
        }
        if (!vapidPublicKey) {
          toast.error("Push isn't set up on the server yet.");
          return;
        }
        const reg = await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) }));
        const res = await saveSubscription(sub.toJSON(), navigator.userAgent);
        if (!res.ok) throw new Error(res.error);
        setSubscribed(true);
        toast.success("Notifications are on for this phone");
      } catch (err) {
        console.error(err);
        toast.error("Couldn't turn on notifications. Try again.");
      }
    });
  }

  function disableDevice() {
    startTransition(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removeSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setSubscribed(false);
      toast.success("This phone won't get notifications");
    });
  }

  function toggle(key: PrefKey, value: boolean) {
    setPrefs((p) => ({ ...p, [key]: value }));
    startTransition(async () => {
      const res = await setNotificationPref(key, value);
      if (!res.ok) {
        setPrefs((p) => ({ ...p, [key]: !value }));
        toast.error(res.error);
      }
    });
  }

  if (!ready) return <div className="h-24 animate-pulse rounded-2xl bg-muted" />;

  const needsInstall = isIOS && !isStandalone;

  return (
    <div className="space-y-3">
      {needsInstall ? (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="mb-3 font-semibold">On iPhone, notifications need the app on your Home Screen first</p>
          <IOSInstallSteps />
          <p className="mt-3 text-sm text-muted-foreground">Needs iOS 16.4 or later.</p>
        </div>
      ) : !pushSupported ? (
        <p className="rounded-2xl bg-muted px-4 py-3 text-[15px]">This browser can&apos;t receive notifications.</p>
      ) : subscribed ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <BellRing className="size-6 shrink-0 text-primary" />
          <p className="flex-1 text-[15px] font-semibold">This phone gets notifications</p>
          <Button size="sm" variant="ghost" disabled={pending} onClick={disableDevice}>
            <BellOff />
            Turn off
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl bg-accent p-4 text-accent-foreground">
          <p className="font-semibold">Know when {partnerName} adds an idea or asks you out</p>
          <Button className="mt-3 w-full" disabled={pending || permission === "denied"} onClick={enable}>
            <BellRing />
            {permission === "denied" ? "Blocked in phone settings" : "Turn on notifications"}
          </Button>
        </div>
      )}

      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        <PrefRow id="pref-enabled" label="Notifications" hint="Master switch for all of them" checked={prefs.enabled} onChange={(v) => toggle("enabled", v)} strong />
        <PrefRow id="pref-new" label="New ideas" checked={prefs.onNewIdea} disabled={!prefs.enabled} onChange={(v) => toggle("onNewIdea", v)} />
        <PrefRow id="pref-done" label="Completed dates" checked={prefs.onCompletion} disabled={!prefs.enabled} onChange={(v) => toggle("onCompletion", v)} />
        <PrefRow id="pref-req" label="Date requests" checked={prefs.onDateRequest} disabled={!prefs.enabled} onChange={(v) => toggle("onDateRequest", v)} />
      </ul>

      {subscribed && (
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await sendTestNotification();
              if (res.ok) toast.success("Test sent");
              else toast.error(res.error);
            })
          }
        >
          Send a test notification
        </Button>
      )}
    </div>
  );
}

function PrefRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
  strong,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
  strong?: boolean;
}) {
  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-2">
      <label htmlFor={id} className={disabled ? "flex-1 opacity-50" : "flex-1"}>
        <span className={strong ? "font-semibold" : "font-medium"}>{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </label>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </li>
  );
}
