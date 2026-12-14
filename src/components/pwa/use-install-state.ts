"use client";

import { useSyncExternalStore } from "react";

export type InstallState = {
  ready: boolean;
  isIOS: boolean;
  isStandalone: boolean;
  pushSupported: boolean;
};

const SERVER: InstallState = { ready: false, isIOS: false, isStandalone: false, pushSupported: false };
let cached: InstallState | null = null;

function read(): InstallState {
  if (cached) return cached;
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const pushSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  cached = { ready: true, isIOS, isStandalone, pushSupported };
  return cached;
}

const noop = () => () => {};

/** Browser facts needed for the install and notification helpers. `ready` is false during SSR. */
export function useInstallState(): InstallState {
  return useSyncExternalStore(noop, read, () => SERVER);
}
