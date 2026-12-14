"use server";

import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser, getPartner, displayNameOf } from "@/lib/session";
import { isoDate } from "@/lib/validation";
import type { ActionResult } from "@/lib/action-result";
import { sendPushToPartner } from "@/lib/push";

/** Saves the request and pings the partner. The text itself is sent from the phone's Messages app. */
export async function logDateRequest(ideaId: string, proposedFor: string | null, message: string): Promise<ActionResult> {
  const me = await requireUser();
  const target = await db.query.idea.findFirst({
    where: and(eq(schema.idea.id, ideaId), isNull(schema.idea.deletedAt)),
    columns: { id: true, title: true },
  });
  if (!target) return { ok: false, error: "That idea was deleted" };
  const date = proposedFor && isoDate.safeParse(proposedFor).success ? proposedFor : null;
  const partner = await getPartner(me);

  await db.insert(schema.dateRequest).values({
    ideaId,
    fromUser: me.id,
    toUser: partner?.id ?? null,
    proposedFor: date,
    message: message.slice(0, 1000),
  });

  await sendPushToPartner(me, "date_request", {
    title: `${displayNameOf(me)} wants to go on a date 💕`,
    body: target.title,
    url: `/ideas/${ideaId}`,
    tag: `request-${ideaId}`,
  });
  return { ok: true };
}
