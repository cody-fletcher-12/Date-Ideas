"use client";

import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { useInstallState } from "@/components/pwa/use-install-state";
import { IOSInstallSteps } from "@/components/pwa/ios-install-steps";

const KEY = "install-banner-dismissed";
const subscribe = () => () => {};

/** Shown on iPhone Safari when the app isn't installed yet; dismissible. */
export function InstallBanner() {
  const { ready, isIOS, isStandalone } = useInstallState();
  const dismissedStored = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === "1", () => true);
  const [dismissed, setDismissed] = useState(false);
  if (!ready || !isIOS || isStandalone || dismissedStored || dismissed) return null;
  return (
    <aside className="relative mt-4 rounded-2xl border border-border bg-card p-4 pr-12">
      <p className="mb-3 font-semibold">Put Date Ideas on your Home Screen</p>
      <IOSInstallSteps />
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          localStorage.setItem(KEY, "1");
          setDismissed(true);
        }}
        className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
      >
        <X className="size-5" />
      </button>
    </aside>
  );
}
