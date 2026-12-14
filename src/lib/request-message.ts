import { DEFAULT_REQUEST_TEMPLATE } from "@/lib/validation";

/** "2026-12-20" -> "Saturday, Dec 20" (local, no timezone drift). */
export function formatRequestDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

export function renderRequestMessage(
  template: string | null | undefined,
  vars: { partner: string; title: string; date: string | null; link: string },
): string {
  const t = template?.trim() || DEFAULT_REQUEST_TEMPLATE;
  return t
    .replaceAll("{partner}", vars.partner)
    .replaceAll("{title}", vars.title)
    .replaceAll("{date}", vars.date ? ` on ${formatRequestDate(vars.date)}` : "")
    .replaceAll("{link}", vars.link)
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

export type Platform = "ios" | "android" | "other";

export function detectPlatform(userAgent: string): Platform {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  // iPadOS reports itself as a Mac; touch support gives it away (checked by the caller).
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

/** iPhone wants `sms:+1555&body=`, Android wants `sms:+1555?body=`. */
export function smsHref(phone: string, body: string, platform: Platform): string {
  const sep = platform === "ios" ? "&" : "?";
  return `sms:${phone}${sep}body=${encodeURIComponent(body)}`;
}
