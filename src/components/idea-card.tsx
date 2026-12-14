import Link from "next/link";
import { Check, MapPin } from "lucide-react";
import { CategoryChip, type CategoryLike } from "@/components/category-chip";
import { PersonAvatar, personName, type PersonLike } from "@/components/person";
import { COST_MARKS, type CostLevel } from "@/lib/constants";
import type { IdeaCard as IdeaCardData } from "@/lib/data";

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
      {idea.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={idea.coverUrl}
          alt=""
          loading="lazy"
          className="size-[76px] shrink-0 rounded-xl bg-muted object-cover"
        />
      )}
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
