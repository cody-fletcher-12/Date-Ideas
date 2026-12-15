"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { swatchOrDefault } from "@/lib/palette";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Segmented } from "@/components/segmented";
import type { CategoryLike } from "@/components/category-chip";
import {
  BY_LABELS,
  BY_OPTIONS,
  DEFAULT_FILTERS,
  SORT_LABELS,
  SORTS,
  STATUS_LABELS,
  STATUSES,
  toSearch,
  toggleCat,
  type Filters,
} from "@/lib/filters";

export function FilterBar({
  filters,
  categories,
  partnerName,
}: {
  filters: Filters;
  categories: CategoryLike[];
  partnerName: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q);
  const [open, setOpen] = useState(false);
  const typing = useRef<number | undefined>(undefined);

  // Keep the box in sync when the URL changes elsewhere (back button, clear).
  const [lastUrlQ, setLastUrlQ] = useState(filters.q);
  if (filters.q !== lastUrlQ) {
    setLastUrlQ(filters.q);
    setQ(filters.q);
  }

  function go(next: Filters) {
    startTransition(() => router.replace(`${pathname}${toSearch(next)}`, { scroll: false }));
  }

  useEffect(() => () => window.clearTimeout(typing.current), []);

  function onSearch(value: string) {
    setQ(value);
    window.clearTimeout(typing.current);
    typing.current = window.setTimeout(() => go({ ...filters, q: value.trim() }), 300);
  }

  const extra = (filters.status !== "all" ? 1 : 0) + (filters.by !== "anyone" ? 1 : 0) + (filters.sort !== "new" ? 1 : 0);
  const byLabel = (b: (typeof BY_OPTIONS)[number]) => (b === "partner" ? partnerName : BY_LABELS[b]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search ideas</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search ideas, places, notes"
            enterKeyHint="search"
            className="h-11 w-full rounded-xl border border-input bg-card pr-10 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                go({ ...filters, q: "" });
              }}
              className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
        <Button
          variant="outline"
          size="icon"
          className="relative bg-card"
          onClick={() => setOpen(true)}
          aria-label={`More filters${extra ? `, ${extra} on` : ""}`}
        >
          <SlidersHorizontal />
          {extra > 0 && (
            <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              {extra}
            </span>
          )}
        </Button>
      </div>

      {categories.length > 0 && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filter by category"
        >
          {categories.map((c) => {
            const on = filters.cats.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                data-swatch={swatchOrDefault(c.color)}
                onClick={() => go(toggleCat(filters, c.id))}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                  on
                    ? "border-[var(--sw)] bg-[var(--sw-bg)] text-[var(--sw-fg)]"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {c.emoji && <span aria-hidden="true">{c.emoji}</span>}
                {c.name}
              </button>
            );
          })}
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-safe">
          <SheetHeader>
            <SheetTitle className="font-display text-2xl">Filter and sort</SheetTitle>
            <SheetDescription className="sr-only">Choose which ideas to show and in what order.</SheetDescription>
          </SheetHeader>
          <div className="space-y-5 px-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Status</legend>
              <Segmented
                label="Status"
                value={filters.status}
                options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
                onChange={(status) => go({ ...filters, status })}
              />
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Added by</legend>
              <Segmented
                label="Added by"
                value={filters.by}
                options={BY_OPTIONS.map((b) => ({ value: b, label: byLabel(b) }))}
                onChange={(by) => go({ ...filters, by })}
              />
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Sort</legend>
              <div className="grid grid-cols-2 gap-2">
                {SORTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={filters.sort === s}
                    onClick={() => go({ ...filters, sort: s })}
                    className={cn(
                      "h-11 rounded-xl border px-3 text-sm font-semibold transition-colors",
                      filters.sort === s
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {SORT_LABELS[s]}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <SheetFooter className="flex-row gap-2">
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => {
                setQ("");
                go({ ...DEFAULT_FILTERS, list: filters.list });
              }}
            >
              Reset all
            </Button>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              Show ideas
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
