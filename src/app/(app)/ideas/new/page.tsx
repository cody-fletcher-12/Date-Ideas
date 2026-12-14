import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { EMPTY_IDEA, IdeaForm } from "@/components/forms/idea-form";
import { FormSkeleton } from "@/components/forms/form-skeleton";

export const metadata: Metadata = { title: "Add an idea" };

export default function NewIdeaPage() {
  return (
    <>
      <PageHeader title="New idea" back="/" />
      <main className="mx-auto max-w-xl px-4 pt-2">
        <Suspense fallback={<FormSkeleton />}>
          <NewIdeaForm />
        </Suspense>
      </main>
    </>
  );
}

async function NewIdeaForm() {
  await requireUser();
  const categories = await listCategories();
  return <IdeaForm initial={EMPTY_IDEA} categories={categories} />;
}
