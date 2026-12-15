/**
 * List filters live in the URL so refresh and shared links keep them.
 * Pure helpers here (no server imports) so they can be unit tested and
 * used on both client and server.
 */

export const LISTS = ["jar", "bucket"] as const;
export type IdeaList = (typeof LISTS)[number];
export const LIST_LABELS: Record<IdeaList, string> = { jar: "Date jar", bucket: "Bucket list" };

export function parseList(value: string | string[] | undefined | null): IdeaList {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "bucket" ? "bucket" : "jar";
}

export const STATUSES = ["all", "todo", "done"] as const;
export const BY_OPTIONS = ["anyone", "me", "partner"] as const;
export const SORTS = ["new", "old", "recent", "az"] as const;

export type Status = (typeof STATUSES)[number];
export type By = (typeof BY_OPTIONS)[number];
export type Sort = (typeof SORTS)[number];

export type Filters = {
  list: IdeaList;
  cats: string[];
  status: Status;
  by: By;
  q: string;
  sort: Sort;
};

export const DEFAULT_FILTERS: Filters = { list: "jar", cats: [], status: "all", by: "anyone", q: "", sort: "new" };

export const STATUS_LABELS: Record<Status, string> = { all: "All", todo: "Not done yet", done: "Completed" };
export const BY_LABELS: Record<By, string> = { anyone: "Anyone", me: "Me", partner: "Partner" };
export const SORT_LABELS: Record<Sort, string> = {
  new: "Newest first",
  old: "Oldest first",
  recent: "Recently completed",
  az: "A to Z",
};

type ParamValue = string | string[] | undefined;
type ParamsLike = Record<string, ParamValue> | URLSearchParams;

function get(params: ParamsLike, key: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(key);
  const v = params[key];
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

function oneOf<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value ?? "") ? (value as T) : fallback;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseFilters(params: ParamsLike): Filters {
  const cats = get(params, "cat")
    .flatMap((c) => c.split(","))
    .map((c) => c.trim())
    .filter((c) => UUID.test(c));
  return {
    list: parseList(get(params, "list")[0]),
    cats: Array.from(new Set(cats)),
    status: oneOf(get(params, "status")[0], STATUSES, "all"),
    by: oneOf(get(params, "by")[0], BY_OPTIONS, "anyone"),
    q: (get(params, "q")[0] ?? "").trim().slice(0, 100),
    sort: oneOf(get(params, "sort")[0], SORTS, "new"),
  };
}

/** Builds "?cat=..&status=.." with defaults left out. Returns "" when everything is default. */
export function toSearch(f: Partial<Filters>): string {
  const p = new URLSearchParams();
  if (f.list && f.list !== "jar") p.set("list", f.list);
  for (const c of f.cats ?? []) p.append("cat", c);
  if (f.status && f.status !== "all") p.set("status", f.status);
  if (f.by && f.by !== "anyone") p.set("by", f.by);
  if (f.q) p.set("q", f.q);
  if (f.sort && f.sort !== "new") p.set("sort", f.sort);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function activeFilterCount(f: Filters): number {
  return (f.cats.length ? 1 : 0) + (f.status !== "all" ? 1 : 0) + (f.by !== "anyone" ? 1 : 0) + (f.q ? 1 : 0);
}

export function toggleCat(f: Filters, id: string): Filters {
  return { ...f, cats: f.cats.includes(id) ? f.cats.filter((c) => c !== id) : [...f.cats, id] };
}
