import "server-only";
import { and, asc, desc, eq, ilike, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Filters, IdeaList } from "@/lib/filters";
import type { AppUser } from "@/lib/session";
import { TRASH_DAYS } from "@/lib/constants";

const { idea, ideaCategory, category, user } = schema;

export type Category = typeof category.$inferSelect;
export type Person = Pick<AppUser, "id" | "name" | "displayName" | "image" | "color">;

export async function listCategories(): Promise<Category[]> {
  return db.select().from(category).orderBy(asc(category.sortOrder), asc(category.name));
}

export async function listPeople(): Promise<Person[]> {
  return db
    .select({ id: user.id, name: user.name, displayName: user.displayName, image: user.image, color: user.color })
    .from(user)
    .orderBy(asc(user.createdAt));
}

// Raw SQL with explicit table names: Drizzle leaves columns unqualified in
// single-table selects, which would make "id" ambiguous inside subqueries.
const doneCount = sql<number>`(select count(*)::int from completion c where c.idea_id = "idea"."id")`;
const lastDone = sql<string | null>`(select max(c.done_on)::text from completion c where c.idea_id = "idea"."id")`;
const coverUrl = sql<string | null>`(select p.blob_url from photo p where p.idea_id = "idea"."id" order by p.completion_id nulls first, p.created_at limit 1)`;

export type IdeaCard = {
  id: string;
  title: string;
  description: string | null;
  costLevel: string | null;
  locationName: string | null;
  createdBy: string;
  createdAt: Date;
  doneCount: number;
  lastDone: string | null;
  coverUrl: string | null;
  categoryIds: string[];
};

function filterConditions(f: Filters, me: AppUser) {
  const conds = [isNull(idea.deletedAt), eq(idea.list, f.list)];
  if (f.cats.length) {
    conds.push(
      sql`exists (select 1 from idea_category ic where ic.idea_id = "idea"."id" and ic.category_id in (${sql.join(
        f.cats.map((c) => sql`${c}::uuid`),
        sql`, `,
      )}))`,
    );
  }
  const hasCompletion = sql`exists (select 1 from completion c where c.idea_id = "idea"."id")`;
  if (f.status === "done") conds.push(hasCompletion);
  if (f.status === "todo") conds.push(sql`not ${hasCompletion}`);
  if (f.by === "me") conds.push(eq(idea.createdBy, me.id));
  if (f.by === "partner") conds.push(sql`${idea.createdBy} <> ${me.id}`);
  if (f.q) {
    const term = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    conds.push(
      or(
        ilike(idea.title, term),
        ilike(idea.description, term),
        ilike(idea.locationName, term),
        ilike(idea.address, term),
      )!,
    );
  }
  return and(...conds);
}

export async function listIdeas(f: Filters, me: AppUser): Promise<IdeaCard[]> {
  const order =
    f.sort === "old"
      ? [asc(idea.createdAt)]
      : f.sort === "az"
        ? [asc(sql`lower(${idea.title})`)]
        : f.sort === "recent"
          ? [sql`${lastDone} desc nulls last`, desc(idea.createdAt)]
          : [desc(idea.createdAt)];

  const rows = await db
    .select({
      id: idea.id,
      title: idea.title,
      description: idea.description,
      costLevel: idea.costLevel,
      locationName: idea.locationName,
      createdBy: idea.createdBy,
      createdAt: idea.createdAt,
      doneCount,
      lastDone,
      coverUrl,
    })
    .from(idea)
    .where(filterConditions(f, me))
    .orderBy(...order);

  return attachCategoryIds(rows);
}

async function attachCategoryIds<T extends { id: string }>(rows: T[]): Promise<(T & { categoryIds: string[] })[]> {
  if (!rows.length) return [];
  const links = await db
    .select()
    .from(ideaCategory)
    .where(
      inArray(
        ideaCategory.ideaId,
        rows.map((r) => r.id),
      ),
    );
  const byIdea = new Map<string, string[]>();
  for (const l of links) byIdea.set(l.ideaId, [...(byIdea.get(l.ideaId) ?? []), l.categoryId]);
  return rows.map((r) => ({ ...r, categoryIds: byIdea.get(r.id) ?? [] }));
}

export async function countIdeas(list: IdeaList = "jar"): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(idea)
    .where(and(isNull(idea.deletedAt), eq(idea.list, list)));
  return row?.n ?? 0;
}

export type Completion = typeof schema.completion.$inferSelect;
export type Photo = typeof schema.photo.$inferSelect;
export type IdeaDetail = typeof idea.$inferSelect & {
  categoryIds: string[];
  completions: Completion[];
  photos: Photo[];
};

export async function getIdea(id: string, opts: { includeDeleted?: boolean } = {}): Promise<IdeaDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const row = await db.query.idea.findFirst({
    where: (t, { eq, and, isNull }) => (opts.includeDeleted ? eq(t.id, id) : and(eq(t.id, id), isNull(t.deletedAt))),
    with: {
      categories: true,
      completions: { orderBy: (c, { desc }) => [desc(c.doneOn), desc(c.createdAt)] },
      photos: { orderBy: (p, { asc }) => [asc(p.createdAt)] },
    },
  });
  if (!row) return null;
  const { categories, ...rest } = row;
  return { ...rest, categoryIds: categories.map((c) => c.categoryId) };
}

export async function listDeleted() {
  const rows = await db
    .select({
      id: idea.id,
      title: idea.title,
      daysLeft: sql<number>`greatest(0, ${TRASH_DAYS} - floor(extract(epoch from now() - ${idea.deletedAt}) / 86400))::int`,
    })
    .from(idea)
    .where(isNotNull(idea.deletedAt))
    .orderBy(desc(idea.deletedAt));
  return rows;
}

/** Ideas deleted more than TRASH_DAYS ago. Their photos' blobs must be removed too. */
export async function expiredTrash() {
  return db
    .select({ id: idea.id })
    .from(idea)
    .where(lt(idea.deletedAt, sql`now() - make_interval(days => ${TRASH_DAYS})`));
}

export type Memory = {
  completionId: string;
  ideaId: string;
  title: string;
  doneOn: string;
  rating: number | null;
  notes: string | null;
  markedBy: string;
  categoryIds: string[];
  photos: { id: string; blobUrl: string; width: number | null; height: number | null }[];
};

/** Every completed date that has at least one photo, newest first. */
export async function listMemories(list: IdeaList = "jar"): Promise<Memory[]> {
  const rows = await db
    .select({
      completionId: schema.completion.id,
      ideaId: idea.id,
      title: idea.title,
      doneOn: schema.completion.doneOn,
      rating: schema.completion.rating,
      notes: schema.completion.notes,
      markedBy: schema.completion.markedBy,
    })
    .from(schema.completion)
    .innerJoin(idea, sql`${idea.id} = ${schema.completion.ideaId}`)
    .where(
      and(
        isNull(idea.deletedAt),
        eq(idea.list, list),
        sql`exists (select 1 from photo p where p.completion_id = "completion"."id")`,
      ),
    )
    .orderBy(desc(schema.completion.doneOn), desc(schema.completion.createdAt));
  if (!rows.length) return [];

  const photos = await db
    .select({
      id: schema.photo.id,
      completionId: schema.photo.completionId,
      blobUrl: schema.photo.blobUrl,
      width: schema.photo.width,
      height: schema.photo.height,
    })
    .from(schema.photo)
    .where(
      inArray(
        schema.photo.completionId,
        rows.map((r) => r.completionId),
      ),
    )
    .orderBy(asc(schema.photo.createdAt));
  const byCompletion = new Map<string, Memory["photos"]>();
  for (const { completionId, ...p } of photos) {
    byCompletion.set(completionId!, [...(byCompletion.get(completionId!) ?? []), p]);
  }
  const withCats = await attachCategoryIds(rows.map((r) => ({ ...r, id: r.ideaId })));
  return withCats.map((r) => ({
    completionId: r.completionId,
    ideaId: r.ideaId,
    title: r.title,
    doneOn: r.doneOn,
    rating: r.rating,
    notes: r.notes,
    markedBy: r.markedBy,
    categoryIds: r.categoryIds,
    photos: byCompletion.get(r.completionId) ?? [],
  }));
}
