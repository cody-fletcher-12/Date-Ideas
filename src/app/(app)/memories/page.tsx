import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BookHeart, ImagePlus, Images } from "lucide-react";
import { requireUser } from "@/lib/session";
import { listCategories, listMemories, listPeople, type Memory } from "@/lib/data";
import { formatIsoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { CategoryChip, type CategoryLike } from "@/components/category-chip";
import { PersonAvatar, personName, type PersonLike } from "@/components/person";
import { Stars } from "@/components/ideas/star-rating";
import { PhotoCarousel } from "@/components/photos/photo-carousel";
import { Button } from "@/components/ui/button";
import { ListTabs } from "@/components/list-tabs";
import { EmojiTile, Thumb } from "@/components/thumb";
import { ViewToggle } from "@/components/view-toggle";
import { parseList } from "@/lib/filters";
import { getViewMode } from "@/lib/view-mode.server";

export const metadata: Metadata = { title: "Memories" };

export default function MemoriesPage({ searchParams }: PageProps<"/memories">) {
  return (
    <main className="mx-auto max-w-xl px-4 pt-safe">
      <Suspense fallback={<MemoriesSkeleton />}>
        <MemoryBook searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function monthLabel(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** The date's entry on the idea page, where photos can be added. */
function entryHref(m: Memory) {
  return `/ideas/${m.ideaId}#date-${m.completionId}`;
}

async function MemoryBook({ searchParams }: { searchParams: PageProps<"/memories">["searchParams"] }) {
  const me = await requireUser();
  const list = parseList((await searchParams).list);
  const bucket = list === "bucket";
  const [memories, categories, people, view] = await Promise.all([
    listMemories(list),
    listCategories(),
    listPeople(),
    getViewMode("memories"),
  ]);
  const catById = new Map(categories.map((c) => [c.id, c]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const photoCount = memories.reduce((n, m) => n + m.photos.length, 0);
  const grid = view === "grid";

  const months: { label: string; items: Memory[] }[] = [];
  for (const m of memories) {
    const label = monthLabel(m.doneOn);
    const last = months.at(-1);
    if (last?.label === label) last.items.push(m);
    else months.push({ label, items: [m] });
  }

  return (
    <>
      <header className="flex items-end justify-between gap-3 pt-6 pb-2">
        <div>
          <h1 className="font-display text-[2.1rem] leading-none font-semibold">Memories</h1>
          {memories.length > 0 && (
            <p className="mt-1.5 text-sm text-muted-foreground tabular">
              {memories.length === 1 ? "1 date" : `${memories.length} dates`} · {photoCount === 1 ? "1 photo" : `${photoCount} photos`}
            </p>
          )}
        </div>
        {memories.length > 0 && <ViewToggle page="memories" value={view} />}
      </header>

      <div className="pt-2 pb-2">
        <ListTabs label="Which memories" current={list} hrefFor={(l) => (l === "bucket" ? "/memories?list=bucket" : "/memories")} />
      </div>

      {memories.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-accent px-6 py-9 text-accent-foreground">
          <BookHeart className="size-9" />
          <p className="mt-4 font-display text-2xl leading-tight font-semibold text-balance">
            {bucket ? "Your first big adventure goes here." : "Your memory book starts with your first date."}
          </p>
          <p className="mt-3 text-[15px] opacity-85">
            {bucket
              ? "When you tick something off the bucket list, it gets its own page here. Add photos from the trip to bring it to life."
              : "When you mark a date as done, it shows up here. Add a few photos from it to bring it to life."}
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href={bucket ? "/?list=bucket" : "/"}>{bucket ? "See your bucket list" : "See your date ideas"}</Link>
          </Button>
        </div>
      ) : (
        <div className="pb-8">
          {months.map((month) => (
            <section key={month.label} aria-labelledby={`m-${month.label}`}>
              <h2
                id={`m-${month.label}`}
                className="sticky top-0 z-10 -mx-4 bg-background/90 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-2 font-display text-lg font-semibold text-muted-foreground backdrop-blur-md"
              >
                {month.label}
              </h2>
              {grid ? (
                <ol className="grid grid-cols-2 gap-3 pt-2 pb-4">
                  {month.items.map((m) => (
                    <li key={m.completionId}>
                      <MemoryTile memory={m} category={catById.get(m.categoryIds[0] ?? "")} />
                    </li>
                  ))}
                </ol>
              ) : (
                <ol className="space-y-6 pt-2 pb-4">
                  {month.items.map((m, i) => (
                    <li key={m.completionId}>
                      <MemoryCard
                        memory={m}
                        tilt={i % 2 === 0 ? "left" : "right"}
                        categories={m.categoryIds.map((id) => catById.get(id)).filter((c) => !!c)}
                        by={personById.get(m.markedBy)}
                        meId={me.id}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function MemoryCard({
  memory: m,
  tilt,
  categories,
  by,
  meId,
}: {
  memory: Memory;
  tilt: "left" | "right";
  categories: CategoryLike[];
  by: PersonLike | undefined;
  meId: string;
}) {
  return (
    <article
      className={cn(
        "rounded-[1.25rem] border border-border/80 bg-card p-2.5 pb-4 shadow-[0_1px_2px_oklch(0.3_0.04_25/0.08),0_10px_28px_-14px_oklch(0.35_0.08_25/0.35)] dark:shadow-none",
        // A slight tilt, alternating, like prints taped into a book.
        tilt === "left" ? "-rotate-[0.6deg]" : "rotate-[0.6deg]",
      )}
    >
      {m.photos.length > 0 ? (
        <PhotoCarousel photos={m.photos} label={m.title} />
      ) : (
        <Link
          href={entryHref(m)}
          className="flex h-28 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/50 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ImagePlus className="size-5" />
          Add photos from this date
        </Link>
      )}
      <div className="px-2 pt-3.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{formatIsoDate(m.doneOn, { year: false, weekday: true })}</span>
          <Stars value={m.rating} />
        </p>
        <Link href={`/ideas/${m.ideaId}`} className="mt-1 block font-display text-[1.45rem] leading-tight font-semibold text-balance">
          {m.title}
        </Link>
        {m.notes && <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap">{m.notes}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {categories.map((c) => (
            <CategoryChip key={c.id} category={c} />
          ))}
          <span className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <PersonAvatar person={by} size="xs" />
            {by?.id === meId ? "You" : personName(by)}
          </span>
        </div>
      </div>
    </article>
  );
}

/** Grid tile: first photo (or the category emoji), date and title. Tap opens that date on the idea page. */
function MemoryTile({ memory: m, category }: { memory: Memory; category: CategoryLike | undefined }) {
  const cover = m.photos[0];
  return (
    <Link
      href={entryHref(m)}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_oklch(0.3_0.04_25/0.08),0_6px_18px_-10px_oklch(0.35_0.08_25/0.3)] transition-transform duration-200 ease-out active:scale-[0.98] dark:shadow-none"
    >
      <span className="relative block aspect-square">
        {cover ? (
          <Thumb src={cover.blobUrl} sizes="(max-width: 576px) 50vw, 288px" className="absolute inset-0" />
        ) : (
          <EmojiTile category={category} className="absolute inset-0">
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold">
              <ImagePlus className="size-3.5" />
              Add photos
            </span>
          </EmojiTile>
        )}
        {m.photos.length > 1 && (
          <span className="absolute top-2 right-2 inline-flex h-6 items-center gap-1 rounded-full bg-black/55 px-2 text-xs font-semibold text-white tabular backdrop-blur-sm">
            <Images className="size-3.5" aria-hidden="true" />
            {m.photos.length}
            <span className="sr-only">photos</span>
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 px-3 pt-2 pb-3">
        <span className="flex items-center justify-between gap-1 text-xs font-semibold text-muted-foreground">
          {formatIsoDate(m.doneOn, { year: false })}
          {m.rating ? <TileRating value={m.rating} /> : null}
        </span>
        <span className="line-clamp-2 font-display text-[1.05rem] leading-snug font-semibold text-balance text-foreground">{m.title}</span>
      </span>
    </Link>
  );
}

function TileRating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 tabular" aria-label={`${value} out of 5 stars`}>
      <span aria-hidden="true" className="text-[var(--swatch-honey)]">
        ★
      </span>
      <span aria-hidden="true">{value}</span>
    </span>
  );
}

function MemoriesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading memories">
      <div className="pt-6 pb-4">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="aspect-[4/5] animate-pulse rounded-[1.25rem] bg-muted" />
    </div>
  );
}
