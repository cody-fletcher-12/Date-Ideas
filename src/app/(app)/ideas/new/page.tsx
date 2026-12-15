import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { EMPTY_IDEA, IdeaForm } from "@/components/forms/idea-form";
import { FormSkeleton } from "@/components/forms/form-skeleton";
import { parseList } from "@/lib/filters";

export const metadata: Metadata = { title: "Add an idea" };

export default function NewIdeaPage({ searchParams }: PageProps<"/ideas/new">) {
  return (
    <>
      <PageHeader title="New idea" back="/" />
      <main className="mx-auto max-w-xl px-4 pt-2">
        <Suspense fallback={<FormSkeleton />}>
          <NewIdeaForm searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function NewIdeaForm({ searchParams }: { searchParams: PageProps<"/ideas/new">["searchParams"] }) {
  await requireUser();
  const [categories, params] = await Promise.all([listCategories(), searchParams]);
  return <IdeaForm initial={EMPTY_IDEA} list={parseList(params.list)} categories={categories} />;
}
