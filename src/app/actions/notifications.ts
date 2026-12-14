"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";
import { pushConfigured, sendPushToSelf } from "@/lib/push";

const subscriptionInput = z.object({
  endpoint: z.url().max(2000),
  keys: z.object({ p256dh: z.string().min(1).max(500), auth: z.string().min(1).max(500) }),
});

export async function saveSubscription(sub: unknown, userAgent: string): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = subscriptionInput.safeParse(sub);
  if (!parsed.success) return { ok: false, error: "The browser returned an invalid subscription" };
  const { endpoint, keys } = parsed.data;
  await db
    .insert(schema.pushSubscription)
    .values({ userId: me.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent: userAgent.slice(0, 300) })
    .onConflictDoUpdate({
      target: schema.pushSubscription.endpoint,
      set: { userId: me.id, p256dh: keys.p256dh, auth: keys.auth, userAgent: userAgent.slice(0, 300) },
    });
  revalidatePath("/settings");
  return { ok: true };
}

export async function removeSubscription(endpoint: string): Promise<ActionResult> {
  const me = await requireUser();
  await db
    .delete(schema.pushSubscription)
    .where(and(eq(schema.pushSubscription.endpoint, endpoint), eq(schema.pushSubscription.userId, me.id)));
  revalidatePath("/settings");
  return { ok: true };
}

const prefKeys = ["enabled", "onNewIdea", "onCompletion", "onDateRequest"] as const;
export type PrefKey = (typeof prefKeys)[number];

export async function setNotificationPref(key: PrefKey, value: boolean): Promise<ActionResult> {
  const me = await requireUser();
  if (!prefKeys.includes(key)) return { ok: false, error: "Unknown setting" };
  await db
    .insert(schema.notificationPref)
    .values({ userId: me.id, [key]: value })
    .onConflictDoUpdate({ target: schema.notificationPref.userId, set: { [key]: value } });
  revalidatePath("/settings");
  return { ok: true };
}

/** Sends a test notification to the current user's own devices. */
export async function sendTestNotification(): Promise<ActionResult> {
  const me = await requireUser();
  if (!pushConfigured()) return { ok: false, error: "Push isn't set up on the server yet (VAPID keys are missing)" };
  const sent = await sendPushToSelf(me, {
    title: "Notifications are on",
    body: "This is what a heads-up from your partner will look like.",
    url: "/settings",
    tag: "test",
  });
  return sent ? { ok: true } : { ok: false, error: "This device isn't subscribed yet" };
}
