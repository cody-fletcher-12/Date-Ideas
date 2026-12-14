import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { listDeleted } from "@/lib/data";
import { purgeExpiredTrash } from "@/app/actions/ideas";
import { TRASH_DAYS } from "@/lib/constants";
import { PageHeader } from "@/components/page-header";
import { TrashItem } from "./trash-item";

export const metadata: Metadata = { title: "Recently deleted" };

export default function TrashPage() {
  return (
    <>
      <PageHeader title="Recently deleted" back="/settings" />
      <main className="mx-auto max-w-xl px-4 pb-10">
        <p className="pt-1 pb-4 text-[15px] text-muted-foreground">
          Deleted ideas stay here for {TRASH_DAYS} days, then they&apos;re gone for good along with their photos.
        </p>
        <Suspense fallback={<div className="h-16 animate-pulse rounded-2xl bg-muted" />}>
          <TrashList />
        </Suspense>
      </main>
    </>
  );
}

async function TrashList() {
  await requireUser();
  await purgeExpiredTrash();
  const items = await listDeleted();
  if (!items.length) return <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-muted-foreground">Nothing here.</p>;
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {items.map((i) => (
        <TrashItem key={i.id} id={i.id} title={i.title} daysLeft={i.daysLeft} />
      ))}
    </ul>
  );
}
