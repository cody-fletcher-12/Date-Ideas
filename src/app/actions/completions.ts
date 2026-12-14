"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser, displayNameOf } from "@/lib/session";
import { completionInput, type CompletionInput } from "@/lib/validation";
import { fieldErrors, type ActionResult } from "@/lib/action-result";
import { sendPushToPartner } from "@/lib/push";
import { deleteBlobs } from "@/lib/blob";

const { completion, idea, photo } = schema;

export async function addCompletion(ideaId: string, input: CompletionInput): Promise<ActionResult<{ id: string }>> {
  const me = await requireUser();
  const parsed = completionInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };

  const target = await db.query.idea.findFirst({
    where: and(eq(idea.id, ideaId), isNull(idea.deletedAt)),
    columns: { id: true, title: true },
  });
  if (!target) return { ok: false, error: "That idea was deleted" };

  const [row] = await db
    .insert(completion)
    .values({ ideaId, ...parsed.data, markedBy: me.id })
    .returning({ id: completion.id });

  const stars = parsed.data.rating ? ` ${"★".repeat(parsed.data.rating)}` : "";
  await sendPushToPartner(me, "completion", {
    title: `${displayNameOf(me)} marked a date as done${stars}`,
    body: target.title,
    url: `/ideas/${ideaId}`,
    tag: `done-${row.id}`,
  });

  revalidatePath("/", "layout");
  return { ok: true, data: { id: row.id } };
}

export async function updateCompletion(id: string, input: CompletionInput): Promise<ActionResult> {
  await requireUser();
  const parsed = completionInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };
  await db.update(completion).set(parsed.data).where(eq(completion.id, id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCompletion(id: string): Promise<ActionResult> {
  await requireUser();
  const photos = await db.select({ url: photo.blobUrl }).from(photo).where(eq(photo.completionId, id));
  await db.delete(completion).where(eq(completion.id, id));
  await deleteBlobs(photos.map((p) => p.url));
  revalidatePath("/", "layout");
  return { ok: true };
}
