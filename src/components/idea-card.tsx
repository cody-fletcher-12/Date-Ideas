import Link from "next/link";
import { Check, MapPin } from "lucide-react";
import { CategoryChip, type CategoryLike } from "@/components/category-chip";
import { PersonAvatar, personName, type PersonLike } from "@/components/person";
import { COST_MARKS, type CostLevel } from "@/lib/constants";
import type { IdeaCard as IdeaCardData } from "@/lib/data";
import { EmojiTile, Thumb } from "@/components/thumb";

export function IdeaCard({
  idea,
  categories,
  author,
  meId,
}: {
  idea: IdeaCardData;
  categories: CategoryLike[];
  author: PersonLike | undefined;
  meId: string;
}) {
  const done = idea.doneCount > 0;
  return (
    <Link
      href={`/ideas/${idea.id}`}
      className="group flex gap-3 rounded-2xl border border-border/80 bg-card p-3.5 shadow-[0_1px_2px_oklch(0.3_0.04_45/0.06),0_4px_14px_-6px_oklch(0.3_0.04_45/0.12)] transition-[transform,box-shadow] duration-200 ease-out active:scale-[0.99] dark:shadow-none"
    >
      {idea.coverUrl && <Thumb src={idea.coverUrl} sizes="76px" className="size-[76px] shrink-0 rounded-xl" />}
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 font-display text-[1.2rem] leading-snug font-semibold text-balance">
            {idea.title}
          </h2>
          {done && (
            <span
              data-swatch="sage"
              className="mt-0.5 inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--sw-bg)] px-2 text-xs font-semibold text-[var(--sw-fg)]"
            >
              <Check className="size-3.5" strokeWidth={3} />
              {idea.doneCount > 1 ? <span className="tabular">Done {idea.doneCount}×</span> : "Done"}
            </span>
          )}
        </div>
        {idea.locationName && (
          <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{idea.locationName}</span>
          </p>
        )}
        {categories.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <CategoryChip key={c.id} category={c} />
            ))}
          </div>
        )}
        <div className="mt-2.5 flex items-center gap-2 text-sm text-muted-foreground">
          <PersonAvatar person={author} size="xs" />
          <span className="min-w-0 truncate">
            {author?.id === meId ? "You" : personName(author)}
          </span>
          {idea.costLevel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium tabular">{COST_MARKS[idea.costLevel as CostLevel]}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

/** Compact grid tile: picture (or category emoji), title and a done badge. Tap opens the full idea. */
export function IdeaTile({ idea, categories }: { idea: IdeaCardData; categories: CategoryLike[] }) {
  const done = idea.doneCount > 0;
  return (
    <Link
      href={`/ideas/${idea.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_oklch(0.3_0.04_45/0.06),0_4px_14px_-6px_oklch(0.3_0.04_45/0.12)] transition-transform duration-200 ease-out active:scale-[0.98] dark:shadow-none"
    >
      <span className="relative block aspect-[4/3]">
        {idea.coverUrl ? (
          <Thumb src={idea.coverUrl} sizes="(max-width: 576px) 50vw, 288px" className="absolute inset-0" />
        ) : (
          <EmojiTile category={categories[0]} className="absolute inset-0" />
        )}
        {done && (
          <span
            data-swatch="sage"
            className="absolute top-2 right-2 inline-flex h-6 items-center gap-1 rounded-full bg-[var(--sw-bg)] px-2 text-xs font-semibold text-[var(--sw-fg)] shadow-sm"
          >
            <Check className="size-3.5" strokeWidth={3} />
            {idea.doneCount > 1 ? <span className="tabular">{idea.doneCount}×</span> : <span className="sr-only">Done</span>}
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 px-3 pt-2.5 pb-3">
        <span className="line-clamp-2 font-display text-[1.05rem] leading-snug font-semibold text-balance">{idea.title}</span>
        {categories.length > (idea.coverUrl ? 0 : 1) && (
          <span className="mt-auto text-sm leading-none" aria-hidden="true">
            {categories.map((c) => c.emoji).filter(Boolean).join(" ")}
          </span>
        )}
      </span>
    </Link>
  );
}

export function IdeaTileSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="aspect-[4/3] animate-pulse bg-muted" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-4/5 animate-pulse rounded-md bg-muted" />
      </div>
    </div>
  );
}

export function IdeaCardSkeleton() {
  return (
    <div className="flex gap-3 rounded-2xl border border-border/60 bg-card p-3.5">
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="h-5 w-3/5 animate-pulse rounded-md bg-muted" />
        <div className="flex gap-1.5">
          <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
          <div className="h-6 w-16 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="h-4 w-24 animate-pulse rounded-md bg-muted" />
      </div>
    </div>
  );
}
