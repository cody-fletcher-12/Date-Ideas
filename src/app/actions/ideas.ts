"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser, displayNameOf } from "@/lib/session";
import { ideaInput, type IdeaInput } from "@/lib/validation";
import { fieldErrors, type ActionResult } from "@/lib/action-result";
import { sendPushToPartner } from "@/lib/push";
import { deleteBlobs } from "@/lib/blob";
import { expiredTrash } from "@/lib/data";

const { idea, ideaCategory, photo } = schema;

function toRow(data: ReturnType<typeof ideaInput.parse>) {
  return {
    list: data.list,
    title: data.title,
    description: data.description,
    costLevel: data.costLevel,
    estCost: data.estCost === null ? null : data.estCost.toFixed(2),
    locationName: data.locationName,
    address: data.address,
    mapsUrl: data.mapsUrl,
    linkUrl: data.linkUrl,
  };
}

async function validCategoryIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db
    .select({ id: schema.category.id })
    .from(schema.category)
    .where(inArray(schema.category.id, ids));
  return rows.map((r) => r.id);
}

export async function createIdea(input: IdeaInput): Promise<ActionResult<{ id: string }>> {
  const me = await requireUser();
  const parsed = ideaInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };

  const cats = await validCategoryIds(parsed.data.categoryIds);
  if (!cats.length) return { ok: false, error: "Pick at least one category", fieldErrors: { categoryIds: ["Pick at least one category"] } };

  const [row] = await db
    .insert(idea)
    .values({ ...toRow(parsed.data), createdBy: me.id })
    .returning({ id: idea.id });
  await db.insert(ideaCategory).values(cats.map((categoryId) => ({ ideaId: row.id, categoryId })));

  await sendPushToPartner(me, "new_idea", {
    title: `${displayNameOf(me)} added a date idea`,
    body: parsed.data.title,
    url: `/ideas/${row.id}`,
    tag: `idea-${row.id}`,
  });

  revalidatePath("/", "layout");
  return { ok: true, data: { id: row.id } };
}

export async function updateIdea(id: string, input: IdeaInput): Promise<ActionResult> {
  await requireUser();
  const parsed = ideaInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };

  const cats = await validCategoryIds(parsed.data.categoryIds);
  if (!cats.length) return { ok: false, error: "Pick at least one category", fieldErrors: { categoryIds: ["Pick at least one category"] } };

  const updated = await db
    .update(idea)
    .set(toRow(parsed.data))
    .where(and(eq(idea.id, id), isNull(idea.deletedAt)))
    .returning({ id: idea.id });
  if (!updated.length) return { ok: false, error: "That idea was deleted" };

  await db.delete(ideaCategory).where(eq(ideaCategory.ideaId, id));
  await db.insert(ideaCategory).values(cats.map((categoryId) => ({ ideaId: id, categoryId })));

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteIdea(id: string): Promise<ActionResult> {
  await requireUser();
  await db.update(idea).set({ deletedAt: new Date() }).where(eq(idea.id, id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function restoreIdea(id: string): Promise<ActionResult> {
  await requireUser();
  await db.update(idea).set({ deletedAt: null }).where(eq(idea.id, id));
  revalidatePath("/", "layout");
  return { ok: true };
}

async function purge(ids: string[]) {
  if (!ids.length) return;
  const photos = await db.select({ url: photo.blobUrl }).from(photo).where(inArray(photo.ideaId, ids));
  await db.delete(idea).where(inArray(idea.id, ids));
  await deleteBlobs(photos.map((p) => p.url));
}

export async function deleteForever(id: string): Promise<ActionResult> {
  await requireUser();
  const rows = await db
    .select({ id: idea.id })
    .from(idea)
    .where(and(eq(idea.id, id), isNotNull(idea.deletedAt)));
  await purge(rows.map((r) => r.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Called when the trash is opened: permanently removes ideas past the 30-day window. */
export async function purgeExpiredTrash() {
  await requireUser();
  const rows = await expiredTrash();
  await purge(rows.map((r) => r.id));
}
