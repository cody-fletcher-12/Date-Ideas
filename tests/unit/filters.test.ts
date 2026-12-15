import { describe, expect, it } from "vitest";
import { activeFilterCount, parseFilters, toSearch, toggleCat } from "@/lib/filters";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("parseFilters", () => {
  it("defaults everything", () => {
    expect(parseFilters({})).toEqual({ list: "jar", cats: [], status: "all", by: "anyone", q: "", sort: "new" });
  });

  it("reads repeated and comma-separated categories, dropping junk", () => {
    expect(parseFilters({ cat: [A, `${B},nope`] }).cats).toEqual([A, B]);
  });

  it("falls back on unknown values", () => {
    const f = parseFilters({ status: "weird", by: "x", sort: "zzz" });
    expect(f).toMatchObject({ status: "all", by: "anyone", sort: "new" });
  });

  it("reads the list, defaulting to the jar", () => {
    expect(parseFilters({ list: "bucket" }).list).toBe("bucket");
    expect(parseFilters({ list: "nope" }).list).toBe("jar");
  });

  it("works with URLSearchParams", () => {
    const f = parseFilters(new URLSearchParams(`cat=${A}&status=todo&q=%20ramen%20`));
    expect(f).toMatchObject({ cats: [A], status: "todo", q: "ramen" });
  });
});

describe("toSearch", () => {
  it("leaves defaults out", () => {
    expect(toSearch(parseFilters({}))).toBe("");
  });

  it("round-trips", () => {
    const f = { list: "bucket" as const, cats: [A, B], status: "done" as const, by: "partner" as const, q: "tacos", sort: "az" as const };
    expect(parseFilters(new URLSearchParams(toSearch(f).slice(1)))).toEqual(f);
  });
});

describe("helpers", () => {
  it("toggles categories", () => {
    const f = parseFilters({});
    expect(toggleCat(toggleCat(f, A), A).cats).toEqual([]);
    expect(toggleCat(f, A).cats).toEqual([A]);
  });

  it("counts active filters (sort doesn't count)", () => {
    expect(activeFilterCount({ list: "jar", cats: [A], status: "todo", by: "anyone", q: "", sort: "az" })).toBe(2);
  });
});
