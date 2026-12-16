import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, MapPin, Pencil } from "lucide-react";
import { requireUser, getPartner } from "@/lib/session";
import { getIdea, listCategories, listPeople } from "@/lib/data";
import { COST_LABELS, type CostLevel } from "@/lib/constants";
import { formatAdded, formatIsoDate } from "@/lib/dates";
import { PageHeader } from "@/components/page-header";
import { CategoryChip } from "@/components/category-chip";
import { PersonAvatar, PersonTag, personName } from "@/components/person";
import { PhotoGrid } from "@/components/photos/photo-grid";
import { IdeaActions } from "@/components/ideas/idea-actions";
import { Stars } from "@/components/ideas/star-rating";
import { CompletionEntryControls } from "@/components/ideas/completion-entry";
import { DeleteIdeaButton } from "@/components/ideas/delete-idea-button";
import { Button } from "@/components/ui/button";

export default function IdeaPage({ params, searchParams }: PageProps<"/ideas/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <IdeaDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function IdeaDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/ideas/[id]">["params"];
  searchParams: PageProps<"/ideas/[id]">["searchParams"];
}) {
  const me = await requireUser();
  const { id } = await params;
  const autoLog = (await searchParams).log === "1";
  const [idea, categories, people, partner] = await Promise.all([getIdea(id), listCategories(), listPeople(), getPartner(me)]);
  if (!idea) notFound();

  const catById = new Map(categories.map((c) => [c.id, c]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const ideaCats = idea.categoryIds.map((cid) => catById.get(cid)).filter((c) => !!c);
  const ideaPhotos = idea.photos.filter((p) => !p.completionId);
  const timesDone = idea.completions.length;
  const mapsHref = idea.mapsUrl ?? (idea.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(idea.address)}` : null);
  const est = idea.estCost ? Number(idea.estCost) : null;

  return (
    <>
      <PageHeader
        title=""
        back={idea.list === "bucket" ? "/?list=bucket" : "/"}
        action={
          <Button asChild variant="ghost" size="icon" aria-label="Edit idea">
            <Link href={`/ideas/${id}/edit`}>
              <Pencil />
            </Link>
          </Button>
        }
      />
      <main className="mx-auto max-w-xl space-y-7 px-4 pb-8">
        {ideaPhotos.length > 0 && <PhotoGrid photos={ideaPhotos} />}

        <section className="space-y-3">
          <h1 className="font-display text-[2rem] leading-[1.08] font-semibold text-balance">{idea.title}</h1>
          {ideaCats.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {ideaCats.map((c) => (
                <CategoryChip key={c.id} category={c} size="md" />
              ))}
            </div>
          )}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <PersonTag person={personById.get(idea.createdBy)} me={me.id} />
            <span className="text-sm text-muted-foreground">· {formatAdded(idea.createdAt)}</span>
          </p>
        </section>

        <IdeaActions
          ideaId={idea.id}
          ideaTitle={idea.title}
          timesDone={timesDone}
          autoLog={autoLog}
          request={{ partnerName: partner ? personName(partner) : null, partnerPhone: partner?.phone ?? null, template: me.requestTemplate }}
        />

        {(idea.description || idea.locationName || idea.address || idea.linkUrl || idea.costLevel || est !== null) && (
          <dl className="divide-y divide-border rounded-2xl border border-border bg-card">
            {idea.description && (
              <div className="px-4 py-3.5">
                <dt className="sr-only">Notes</dt>
                <dd className="text-[15px] leading-relaxed whitespace-pre-wrap">{idea.description}</dd>
              </div>
            )}
            {(idea.locationName || idea.address) && (
              <div className="flex items-start gap-3 px-4 py-3.5">
                <dt>
                  <MapPin className="mt-0.5 size-5 text-muted-foreground" />
                  <span className="sr-only">Place</span>
                </dt>
                <dd className="min-w-0 flex-1">
                  {idea.locationName && <p className="font-semibold">{idea.locationName}</p>}
                  {idea.address && <p className="text-sm text-muted-foreground">{idea.address}</p>}
                  {mapsHref && (
                    <a href={mapsHref} target="_blank" rel="noreferrer" className="mt-1 inline-flex h-9 items-center gap-1 text-sm font-semibold text-primary">
                      Open in Maps <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </dd>
              </div>
            )}
            {!idea.locationName && !idea.address && idea.mapsUrl && (
              <div className="px-4 py-3.5">
                <dt className="sr-only">Map</dt>
                <dd>
                  <a href={idea.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 font-semibold text-primary">
                    <MapPin className="size-4" /> Open in Maps
                  </a>
                </dd>
              </div>
            )}
            {idea.linkUrl && (
              <div className="px-4 py-3.5">
                <dt className="sr-only">Link</dt>
                <dd>
                  <a href={idea.linkUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 max-w-full items-center gap-1.5 font-semibold break-all text-primary">
                    <ExternalLink className="size-4 shrink-0" />
                    {prettyUrl(idea.linkUrl)}
                  </a>
                </dd>
              </div>
            )}
            {(idea.costLevel || est !== null) && (
              <div className="flex justify-between px-4 py-3.5">
                <dt className="text-muted-foreground">Cost</dt>
                <dd className="font-semibold tabular">
                  {[idea.costLevel ? COST_LABELS[idea.costLevel as CostLevel] : null, est !== null ? `about $${est % 1 ? est.toFixed(2) : est}` : null]
                    .filter(Boolean)
                    .join(", ")}
                </dd>
              </div>
            )}
          </dl>
        )}

        <section aria-labelledby="history" className="space-y-3">
          <h2 id="history" className="font-display text-xl font-semibold">
            {timesDone === 0 ? "Not done yet" : timesDone === 1 ? "Done once" : `Done ${timesDone} times`}
          </h2>
          {timesDone === 0 ? (
            <p className="text-[15px] text-muted-foreground">When you go, mark it as done to keep the date, a rating and notes here.</p>
          ) : (
            <ol className="space-y-3">
              {idea.completions.map((c) => {
                const photos = idea.photos.filter((p) => p.completionId === c.id);
                const by = personById.get(c.markedBy);
                return (
                  <li
                    key={c.id}
                    id={`date-${c.id}`}
                    className="grid scroll-mt-6 grid-cols-[1fr_auto] items-start rounded-2xl border border-border bg-card p-4 target:ring-2 target:ring-primary/40"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold">{formatIsoDate(c.doneOn, { year: true, weekday: true })}</span>
                        <Stars value={c.rating} />
                      </p>
                      {c.notes && <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{c.notes}</p>}
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <PersonAvatar person={by} size="xs" />
                        Marked by {by?.id === me.id ? "you" : personName(by)}
                      </p>
                      {photos.length > 0 && <PhotoGrid photos={photos} className="pt-1" />}
                    </div>
                    <CompletionEntryControls
                      ideaId={idea.id}
                      ideaTitle={idea.title}
                      completion={{ id: c.id, doneOn: c.doneOn, rating: c.rating, notes: c.notes }}
                      photos={photos}
                    />
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <DeleteIdeaButton ideaId={idea.id} title={idea.title} />
      </main>
    </>
  );
}

function prettyUrl(url: string) {
  try {
    const u = new URL(url);
    return (u.hostname.replace(/^www\./, "") + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}

function DetailSkeleton() {
  return (
    <>
      <PageHeader title="" back="/" />
      <main aria-busy="true" className="mx-auto max-w-xl space-y-4 px-4">
        <div className="h-9 w-4/5 animate-pulse rounded-lg bg-muted" />
        <div className="flex gap-1.5">
          <div className="h-8 w-24 animate-pulse rounded-full bg-muted" />
          <div className="h-8 w-20 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-12 animate-pulse rounded-xl bg-muted" />
          <div className="h-12 animate-pulse rounded-xl bg-muted" />
        </div>
      </main>
    </>
  );
}
