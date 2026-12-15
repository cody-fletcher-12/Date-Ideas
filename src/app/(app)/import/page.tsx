import type { Metadata } from "next";
import { Suspense } from "react";
import { isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { FormSkeleton } from "@/components/forms/form-skeleton";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Import ideas" };

export default function ImportPage() {
  return (
    <>
      <PageHeader title="Import ideas" back="/settings" />
      <main className="mx-auto max-w-xl px-4 pb-10">
        <Suspense fallback={<FormSkeleton />}>
          <Importer />
        </Suspense>
      </main>
    </>
  );
}

async function Importer() {
  await requireUser();
  const [categories, titles] = await Promise.all([
    listCategories(),
    db.select({ title: schema.idea.title }).from(schema.idea).where(isNull(schema.idea.deletedAt)),
  ]);
  return <ImportForm categories={categories} existingTitles={titles.map((t) => t.title)} />;
}
