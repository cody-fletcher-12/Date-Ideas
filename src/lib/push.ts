import "server-only";
import * as webpush from "web-push";
import { eq, inArray, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import type { AppUser } from "@/lib/session";

export type PushKind = "new_idea" | "completion" | "date_request";

export type PushPayload = { title: string; body: string; url: string; tag?: string };

let configured: boolean | null = null;

function configure(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  configured = Boolean(pub && priv && subject);
  if (configured) webpush.setVapidDetails(subject!, pub!, priv!);
  return configured;
}

const PREF_FIELD = {
  new_idea: "onNewIdea",
  completion: "onCompletion",
  date_request: "onDateRequest",
} as const;

type Sub = typeof schema.pushSubscription.$inferSelect;

async function deliver(subs: Sub[], kind: PushKind | null, payload: PushPayload) {
  if (!subs.length) return;
  let wanted = subs;
  if (kind) {
    const userIds = Array.from(new Set(subs.map((t) => t.userId)));
    const prefs = await db
      .select()
      .from(schema.notificationPref)
      .where(inArray(schema.notificationPref.userId, userIds));
    const prefByUser = new Map(prefs.map((p) => [p.userId, p]));
    wanted = subs.filter((t) => {
      const p = prefByUser.get(t.userId);
      if (!p) return true; // defaults are all on
      return p.enabled && p[PREF_FIELD[kind]];
    });
  }

  const body = JSON.stringify(payload);
  await Promise.all(
    wanted.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
          TTL: 60 * 60 * 24,
          urgency: kind === "date_request" ? "high" : "normal",
        });
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          // The browser unsubscribed or the app was removed.
          await db.delete(schema.pushSubscription).where(eq(schema.pushSubscription.id, s.id));
        } else {
          console.error("push failed", status, err);
        }
      }
    }),
  );
}

export function pushConfigured() {
  return configure();
}

/**
 * Notifies the partner (everyone except `from`) if they have this kind of
 * notification switched on. Never throws: a failed push must not fail the action.
 */
export async function sendPushToPartner(from: AppUser, kind: PushKind, payload: PushPayload) {
  try {
    if (!configure()) return;
    const subs = await db.select().from(schema.pushSubscription).where(ne(schema.pushSubscription.userId, from.id));
    await deliver(subs, kind, payload);
  } catch (err) {
    console.error("sendPushToPartner failed", err);
  }
}

/** Sends to one user's own devices, ignoring their preferences (used for the test button). */
export async function sendPushToSelf(me: AppUser, payload: PushPayload) {
  if (!configure()) return false;
  const subs = await db.select().from(schema.pushSubscription).where(eq(schema.pushSubscription.userId, me.id));
  await deliver(subs, null, payload);
  return subs.length > 0;
}
