"use server";

import { revalidatePath } from "next/cache";
import { isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser, displayNameOf } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";
import { normalizeTitle } from "@/lib/import";
import { sendPushToPartner } from "@/lib/push";
import { SWATCH_KEYS } from "@/lib/palette";

const importInput = z
  .array(
    z.object({
      title: z.string().trim().min(1).max(120),
      categoryIds: z.array(z.uuid()).max(10),
      newCategories: z.array(z.string().trim().min(1).max(40)).max(5),
    }),
  )
  .min(1)
  .max(500);

export async function importIdeas(input: z.input<typeof importInput>): Promise<ActionResult<{ added: number; skipped: number }>> {
  const me = await requireUser();
  const parsed = importInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some lines couldn't be read. Check they have a title and a category." };
  const items = parsed.data;
  if (items.some((i) => i.categoryIds.length + i.newCategories.length === 0)) {
    return { ok: false, error: "Every idea needs a category" };
  }

  // Create any new categories (headings that didn't match an existing one).
  const existing = await db.select().from(schema.category);
  const byName = new Map(existing.map((c) => [c.name.toLowerCase(), c.id]));
  const wanted = Array.from(new Set(items.flatMap((i) => i.newCategories.map((n) => n.trim()))));
  let order = existing.reduce((m, c) => Math.max(m, c.sortOrder), -1);
  for (const name of wanted) {
    if (byName.has(name.toLowerCase())) continue;
    const [row] = await db
      .insert(schema.category)
      .values({ name, color: SWATCH_KEYS[(order + 1) % SWATCH_KEYS.length], sortOrder: ++order, createdBy: me.id })
      .onConflictDoNothing({ target: schema.category.name })
      .returning({ id: schema.category.id });
    if (row) byName.set(name.toLowerCase(), row.id);
  }
  const validIds = new Set([...byName.values()]);

  // Skip anything already in the jar (or repeated in the paste).
  const current = await db.select({ title: schema.idea.title }).from(schema.idea).where(isNull(schema.idea.deletedAt));
  const seen = new Set(current.map((c) => normalizeTitle(c.title)));
  const toAdd: { title: string; categoryIds: string[] }[] = [];
  for (const i of items) {
    const key = normalizeTitle(i.title);
    if (seen.has(key)) continue;
    seen.add(key);
    const cats = Array.from(
      new Set([...i.categoryIds.filter((id) => validIds.has(id)), ...i.newCategories.map((n) => byName.get(n.toLowerCase())).filter((x): x is string => !!x)]),
    );
    if (cats.length) toAdd.push({ title: i.title, categoryIds: cats });
  }

  if (toAdd.length) {
    // Stagger created_at by a millisecond each so "newest first" keeps the pasted order.
    const rows = await db
      .insert(schema.idea)
      .values(toAdd.map((t, idx) => ({ title: t.title, createdBy: me.id, createdAt: sql`now() - make_interval(secs => ${idx / 1000})` })))
      .returning({ id: schema.idea.id, title: schema.idea.title });
    const links = rows.flatMap((r, idx) => toAdd[idx].categoryIds.map((categoryId) => ({ ideaId: r.id, categoryId })));
    if (links.length) await db.insert(schema.ideaCategory).values(links);

    await sendPushToPartner(me, "new_idea", {
      title: `${displayNameOf(me)} filled the jar`,
      body: toAdd.length === 1 ? toAdd[0].title : `${toAdd.length} new date ideas`,
      url: "/",
      tag: "import",
    });
  }

  revalidatePath("/", "layout");
  return { ok: true, data: { added: toAdd.length, skipped: items.length - toAdd.length } };
}
