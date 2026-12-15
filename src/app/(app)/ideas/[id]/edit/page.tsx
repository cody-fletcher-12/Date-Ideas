import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getIdea, listCategories } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { IdeaForm } from "@/components/forms/idea-form";
import { FormSkeleton } from "@/components/forms/form-skeleton";
import { PhotoManager } from "@/components/photos/photo-manager";
import type { CostLevel } from "@/lib/constants";

export const metadata: Metadata = { title: "Edit idea" };

export default function EditIdeaPage({ params }: PageProps<"/ideas/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Edit idea" />
          <main className="mx-auto max-w-xl px-4 pt-2">
            <FormSkeleton />
          </main>
        </>
      }
    >
      <EditIdea params={params} />
    </Suspense>
  );
}

async function EditIdea({ params }: { params: PageProps<"/ideas/[id]/edit">["params"] }) {
  await requireUser();
  const { id } = await params;
  const [idea, categories] = await Promise.all([getIdea(id), listCategories()]);
  if (!idea) notFound();
  const ideaPhotos = idea.photos.filter((p) => !p.completionId);
  return (
    <>
      <PageHeader title="Edit idea" back={`/ideas/${id}`} />
      <main className="mx-auto max-w-xl space-y-8 px-4 pt-2">
        <section aria-labelledby="photos-heading" className="space-y-2">
          <h2 id="photos-heading" className="text-sm font-semibold">
            Photos <span className="font-normal text-muted-foreground">(optional)</span>
          </h2>
          <PhotoManager ideaId={id} completionId={null} photos={ideaPhotos} />
        </section>
        <IdeaForm
          ideaId={id}
          categories={categories}
          initial={{
            list: idea.list,
            title: idea.title,
            categoryIds: idea.categoryIds,
            description: idea.description ?? "",
            costLevel: (idea.costLevel as CostLevel | null) ?? null,
            estCost: idea.estCost ? String(Number(idea.estCost)) : "",
            locationName: idea.locationName ?? "",
            address: idea.address ?? "",
            mapsUrl: idea.mapsUrl ?? "",
            linkUrl: idea.linkUrl ?? "",
          }}
        />
      </main>
    </>
  );
}
