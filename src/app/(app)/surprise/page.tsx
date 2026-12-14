import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser, getPartner } from "@/lib/session";
import { listCategories, listIdeas } from "@/lib/data";
import { activeFilterCount, parseFilters, toSearch } from "@/lib/filters";
import { PageHeader } from "@/components/page-header";
import { personName } from "@/components/person";
import { SurprisePicker } from "./surprise-picker";

export const metadata: Metadata = { title: "Surprise us" };

export default function SurprisePage({ searchParams }: PageProps<"/surprise">) {
  return (
    <>
      <PageHeader title="Surprise us" />
      <main className="mx-auto max-w-xl px-4">
        <Suspense fallback={<div className="mt-6 h-72 animate-pulse rounded-3xl bg-muted" />}>
          <Picker searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Picker({ searchParams }: { searchParams: PageProps<"/surprise">["searchParams"] }) {
  const me = await requireUser();
  const filters = parseFilters(await searchParams);
  const [ideas, categories, partner] = await Promise.all([listIdeas(filters, me), listCategories(), getPartner(me)]);
  const catById = new Map(categories.map((c) => [c.id, c]));

  const filterSummary = [
    ...filters.cats.map((id) => catById.get(id)?.name).filter(Boolean),
    filters.status === "todo" ? "not done yet" : filters.status === "done" ? "completed" : null,
    filters.by === "me" ? "added by you" : filters.by === "partner" ? `added by ${personName(partner)}` : null,
    filters.q ? `matching “${filters.q}”` : null,
  ].filter(Boolean) as string[];

  return (
    <SurprisePicker
      candidates={ideas.map((i) => ({
        id: i.id,
        title: i.title,
        locationName: i.locationName,
        coverUrl: i.coverUrl,
        doneCount: i.doneCount,
        categories: i.categoryIds.map((id) => catById.get(id)!).filter(Boolean),
      }))}
      filterSummary={filterSummary}
      listHref={`/${toSearch(filters)}`}
      filtered={activeFilterCount(filters) > 0}
      request={{ partnerName: partner ? personName(partner) : null, partnerPhone: partner?.phone ?? null, template: me.requestTemplate }}
    />
  );
}
