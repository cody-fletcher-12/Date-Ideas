import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BookHeart } from "lucide-react";
import { requireUser } from "@/lib/session";
import { listCategories, listMemories, listPeople, type Memory } from "@/lib/data";
import { formatIsoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { CategoryChip } from "@/components/category-chip";
import { PersonAvatar, personName } from "@/components/person";
import { Stars } from "@/components/ideas/star-rating";
import { PhotoCarousel } from "@/components/photos/photo-carousel";
import { Button } from "@/components/ui/button";
import { ListTabs } from "@/components/list-tabs";
import { parseList } from "@/lib/filters";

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

async function MemoryBook({ searchParams }: { searchParams: PageProps<"/memories">["searchParams"] }) {
  const me = await requireUser();
  const list = parseList((await searchParams).list);
  const bucket = list === "bucket";
  const [memories, categories, people] = await Promise.all([listMemories(list), listCategories(), listPeople()]);
  const catById = new Map(categories.map((c) => [c.id, c]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const photoCount = memories.reduce((n, m) => n + m.photos.length, 0);

  const months: { label: string; items: Memory[] }[] = [];
  for (const m of memories) {
    const label = monthLabel(m.doneOn);
    const last = months.at(-1);
    if (last?.label === label) last.items.push(m);
    else months.push({ label, items: [m] });
  }

  return (
    <>
      <header className="pt-6 pb-2">
        <h1 className="font-display text-[2.1rem] leading-none font-semibold">Memories</h1>
        {memories.length > 0 && (
          <p className="mt-1.5 text-sm text-muted-foreground tabular">
            {memories.length === 1 ? "1 date" : `${memories.length} dates`} · {photoCount === 1 ? "1 photo" : `${photoCount} photos`}
          </p>
        )}
      </header>

      <div className="pt-2 pb-2">
        <ListTabs label="Which memories" current={list} hrefFor={(l) => (l === "bucket" ? "/memories?list=bucket" : "/memories")} />
      </div>

      {memories.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-accent px-6 py-9 text-accent-foreground">
          <BookHeart className="size-9" />
          <p className="mt-4 font-display text-2xl leading-tight font-semibold text-balance">
            {bucket ? "Your first big adventure goes here." : "Your memory book starts with your first photo."}
          </p>
          <p className="mt-3 text-[15px] opacity-85">
            {bucket
              ? "When you tick something off the bucket list, add photos from the trip. Each one gets its own page here."
              : "When you mark a date as done, add a few photos from it. Every date with photos gets its own page here."}
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href={bucket ? "/?list=bucket&status=done" : "/?status=done"}>
              {bucket ? "See your bucket list" : "See your completed dates"}
            </Link>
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
              <ol className="space-y-6 pt-2 pb-4">
                {month.items.map((m, i) => {
                  const by = personById.get(m.markedBy);
                  return (
                    <li
                      key={m.completionId}
                      className={cn(
                        "rounded-[1.25rem] border border-border/80 bg-card p-2.5 pb-4 shadow-[0_1px_2px_oklch(0.3_0.04_25/0.08),0_10px_28px_-14px_oklch(0.35_0.08_25/0.35)] dark:shadow-none",
                        // A slight tilt, alternating, like prints taped into a book.
                        i % 2 === 0 ? "-rotate-[0.6deg]" : "rotate-[0.6deg]",
                      )}
                    >
                      <PhotoCarousel photos={m.photos} label={m.title} />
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
                          {m.categoryIds.map((id) => catById.get(id)).filter((c) => !!c).map((c) => (
                            <CategoryChip key={c.id} category={c} />
                          ))}
                          <span className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                            <PersonAvatar person={by} size="xs" />
                            {by?.id === me.id ? "You" : personName(by)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </>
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
