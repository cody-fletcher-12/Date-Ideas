"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";
import { deleteBlobs, isBlobUrl } from "@/lib/blob";

const photoInput = z.object({
  ideaId: z.uuid(),
  completionId: z.uuid().nullable(),
  url: z.url(),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
});

export async function attachPhoto(input: z.input<typeof photoInput>): Promise<ActionResult<{ id: string }>> {
  const me = await requireUser();
  const parsed = photoInput.safeParse(input);
  if (!parsed.success || !isBlobUrl(parsed.data.url)) return { ok: false, error: "That upload didn't work" };
  const { ideaId, completionId, url, width, height } = parsed.data;
  if (completionId) {
    const c = await db.query.completion.findFirst({
      where: and(eq(schema.completion.id, completionId), eq(schema.completion.ideaId, ideaId)),
      columns: { id: true },
    });
    if (!c) return { ok: false, error: "That date entry was removed" };
  }
  const [row] = await db
    .insert(schema.photo)
    .values({ ideaId, completionId, blobUrl: url, width, height, uploadedBy: me.id })
    .returning({ id: schema.photo.id });
  revalidatePath("/", "layout");
  return { ok: true, data: { id: row.id } };
}

export async function deletePhoto(id: string): Promise<ActionResult> {
  await requireUser();
  const [row] = await db.delete(schema.photo).where(eq(schema.photo.id, id)).returning({ url: schema.photo.blobUrl });
  if (row) await deleteBlobs([row.url]);
  revalidatePath("/", "layout");
  return { ok: true };
}
