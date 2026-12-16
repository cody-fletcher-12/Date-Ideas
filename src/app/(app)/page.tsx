import { Suspense } from "react";
import Link from "next/link";
import { Plus, SearchX } from "lucide-react";
import { requireUser, getPartner } from "@/lib/session";
import { countIdeas, listCategories, listIdeas, listPeople } from "@/lib/data";
import { activeFilterCount, parseFilters } from "@/lib/filters";
import { FilterBar } from "@/components/filter-bar";
import { IdeaCard, IdeaCardSkeleton, IdeaTile } from "@/components/idea-card";
import { personName } from "@/components/person";
import { Button } from "@/components/ui/button";
import { ClearFiltersLink } from "./clear-filters-link";
import { InstallBanner } from "@/components/pwa/install-banner";
import { ListTabs } from "@/components/list-tabs";
import { ViewToggle } from "@/components/view-toggle";
import { getViewMode } from "@/lib/view-mode.server";

export default function ListPage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto max-w-xl px-4 pt-safe">
      <Suspense fallback={<ListSkeleton />}>
        <IdeaList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function IdeaList({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const me = await requireUser();
  const filters = parseFilters(await searchParams);
  const [categories, people, ideas, partner, total, view] = await Promise.all([
    listCategories(),
    listPeople(),
    listIdeas(filters, me),
    getPartner(me),
    countIdeas(filters.list),
    getViewMode("jar"),
  ]);
  const grid = view === "grid";
  const catById = new Map(categories.map((c) => [c.id, c]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const filtered = activeFilterCount(filters) > 0;
  const bucket = filters.list === "bucket";
  const noun = bucket ? "plan" : "idea";

  return (
    <>
      <header className="flex items-end justify-between gap-3 pt-6 pb-4">
        <div>
          <h1 className="font-display text-[2.1rem] leading-none font-semibold">{bucket ? "Bucket list" : "Our ideas"}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground tabular">
            {filtered ? `${ideas.length} of ${total} ${noun}s` : total === 1 ? `1 ${noun}` : `${total} ${noun}s`}
          </p>
        </div>
        {total > 0 && <ViewToggle page="jar" value={view} />}
      </header>

      <div className="mb-4">
        <ListTabs label="Which list" current={filters.list} hrefFor={(l) => (l === "bucket" ? "/?list=bucket" : "/")} />
      </div>

      <InstallBanner />

      {total > 0 && <FilterBar filters={filters} categories={categories} partnerName={personName(partner)} />}

      <section aria-label="Ideas" className="mt-4 space-y-3 pb-6">
        {grid ? (
          ideas.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {ideas.map((idea) => (
                <IdeaTile key={idea.id} idea={idea} categories={idea.categoryIds.map((id) => catById.get(id)!).filter(Boolean)} />
              ))}
            </div>
          )
        ) : (
          ideas.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              meId={me.id}
              author={personById.get(idea.createdBy)}
              categories={idea.categoryIds.map((id) => catById.get(id)!).filter(Boolean)}
            />
          ))
        )}

        {total === 0 &&
          (bucket ? <BucketFirstRun /> : <FirstRun partnerName={partner ? personName(partner) : null} />)}
        {total > 0 && ideas.length === 0 && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-10 text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <p className="mt-3 font-semibold">Nothing matches those filters</p>
            <p className="mt-1 text-sm text-muted-foreground">Try fewer categories or a different search.</p>
            <ClearFiltersLink list={filters.list} />
          </div>
        )}
      </section>
    </>
  );
}

function FirstRun({ partnerName }: { partnerName: string | null }) {
  return (
    <div className="rounded-3xl bg-accent px-6 py-9 text-accent-foreground">
      <p className="font-display text-2xl leading-tight font-semibold text-balance">
        Start the list with the first thing you&apos;d love to do together.
      </p>
      <p className="mt-3 text-[15px] opacity-85">
        A restaurant you keep walking past, a hike, a movie night theme. Add it here and{" "}
        {partnerName ?? "your partner"} will see it too.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link href="/ideas/new">
            <Plus />
            Add the first idea
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="bg-card">
          <Link href="/import">Import a list</Link>
        </Button>
      </div>
    </div>
  );
}

function BucketFirstRun() {
  return (
    <div className="rounded-3xl bg-accent px-6 py-9 text-accent-foreground">
      <p className="font-display text-2xl leading-tight font-semibold text-balance">
        Dream a little bigger.
      </p>
      <p className="mt-3 text-[15px] opacity-85">
        Weekend getaways, trips, concerts worth travelling for. The big things you want to do together go here.
      </p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/ideas/new?list=bucket">
          <Plus />
          Add to the bucket list
        </Link>
      </Button>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading ideas">
      <div className="pt-6 pb-4">
        <div className="h-9 w-44 animate-pulse rounded-lg bg-muted" />
        <div className="mt-2 h-4 w-16 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-11 animate-pulse rounded-xl bg-muted" />
      <div className="mt-4 space-y-3">
        <IdeaCardSkeleton />
        <IdeaCardSkeleton />
        <IdeaCardSkeleton />
      </div>
    </div>
  );
}
