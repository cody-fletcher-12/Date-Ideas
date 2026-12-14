"use server";

import { revalidatePath } from "next/cache";
import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { categoryInput, type CategoryInput } from "@/lib/validation";
import { fieldErrors, type ActionResult } from "@/lib/action-result";

const { category } = schema;

function isUniqueViolation(err: unknown) {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function createCategory(input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  const me = await requireUser();
  const parsed = categoryInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };
  try {
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${category.sortOrder}), -1)::int` }).from(category);
    const [row] = await db
      .insert(category)
      .values({ ...parsed.data, sortOrder: max + 1, createdBy: me.id })
      .returning({ id: category.id });
    revalidatePath("/", "layout");
    return { ok: true, data: { id: row.id } };
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, error: "There's already a category with that name", fieldErrors: { name: ["Already exists"] } };
    throw err;
  }
}

export async function updateCategory(id: string, input: CategoryInput): Promise<ActionResult> {
  await requireUser();
  const parsed = categoryInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };
  try {
    await db.update(category).set(parsed.data).where(eq(category.id, id));
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, error: "There's already a category with that name", fieldErrors: { name: ["Already exists"] } };
    throw err;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Removes the category from every idea; the ideas themselves stay. */
export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireUser();
  await db.delete(category).where(eq(category.id, id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function moveCategory(id: string, direction: "up" | "down"): Promise<ActionResult> {
  await requireUser();
  const all = await db.select({ id: category.id }).from(category).orderBy(asc(category.sortOrder), asc(category.name));
  const i = all.findIndex((c) => c.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  await Promise.all(all.map((c, idx) => db.update(category).set({ sortOrder: idx }).where(eq(category.id, c.id))));
  revalidatePath("/", "layout");
  return { ok: true };
}
