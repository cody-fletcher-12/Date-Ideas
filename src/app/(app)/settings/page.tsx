import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, ClipboardList, Trash2 } from "lucide-react";
import { count, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser, getPartner } from "@/lib/session";
import { listCategories } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { personName } from "@/components/person";
import { ProfileForm } from "@/components/settings/profile-form";
import { CategoriesManager } from "@/components/settings/categories-manager";
import { NotificationsPanel } from "@/components/settings/notifications-panel";
import { TemplateForm } from "@/components/settings/template-form";
import { ThemePicker } from "@/components/settings/theme-picker";
import { SignOutButton } from "@/components/sign-out-button";
import { FormSkeleton } from "@/components/forms/form-skeleton";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <main className="mx-auto max-w-xl px-4 pb-10">
        <Suspense fallback={<FormSkeleton />}>
          <Settings />
        </Suspense>
      </main>
    </>
  );
}

function Section({ id, title, children, description }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 pt-8 first:pt-3">
      <h2 id={`${id}-h`} className="font-display text-xl font-semibold">
        {title}
      </h2>
      {description && <p className="mt-1 text-[15px] text-muted-foreground">{description}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

async function Settings() {
  const me = await requireUser();
  const [partner, categories, counts, prefRow] = await Promise.all([
    getPartner(me),
    listCategories(),
    db
      .select({ categoryId: schema.ideaCategory.categoryId, n: count() })
      .from(schema.ideaCategory)
      .innerJoin(schema.idea, eq(schema.idea.id, schema.ideaCategory.ideaId))
      .where(isNull(schema.idea.deletedAt))
      .groupBy(schema.ideaCategory.categoryId),
    db.query.notificationPref.findFirst({ where: eq(schema.notificationPref.userId, me.id) }),
  ]);
  const countBy = new Map(counts.map((c) => [c.categoryId, c.n]));
  const partnerName = partner ? personName(partner) : "your partner";
  const prefs = {
    enabled: prefRow?.enabled ?? true,
    onNewIdea: prefRow?.onNewIdea ?? true,
    onCompletion: prefRow?.onCompletion ?? true,
    onDateRequest: prefRow?.onDateRequest ?? true,
  };

  return (
    <>
      <Section id="people" title="You">
        <ProfileForm
          me={{ id: me.id, name: me.name, displayName: me.displayName, image: me.image, color: me.color, phone: me.phone, email: me.email }}
          partner={partner ? { id: partner.id, name: partner.name, displayName: partner.displayName, image: partner.image, color: partner.color, phone: partner.phone } : null}
          partnerName={partner ? personName(partner) : null}
        />
        {!partner && (
          <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm">
            Your partner hasn&apos;t signed in yet. Once they do, you can add their number here too.
          </p>
        )}
      </Section>

      <Section id="categories" title="Categories" description="Deleting a category takes it off ideas but never deletes the ideas.">
        <CategoriesManager categories={categories.map((c) => ({ ...c, ideaCount: countBy.get(c.id) ?? 0 }))} />
      </Section>

      <Section id="notifications" title="Notifications" description="Each of you sets these for yourself.">
        <NotificationsPanel vapidPublicKey={process.env.VAPID_PUBLIC_KEY ?? null} prefs={prefs} partnerName={partnerName} />
      </Section>

      <Section id="message" title="Date request message" description={`What gets pre-filled when you text ${partnerName} a date request.`}>
        <TemplateForm template={me.requestTemplate} partnerName={partner ? personName(partner) : "Love"} />
      </Section>

      <Section id="appearance" title="Appearance">
        <ThemePicker />
      </Section>

      <Section id="more" title="More">
        <Link href="/import" className="mb-2 flex h-14 items-center gap-3 rounded-2xl border border-border bg-card px-4 font-medium">
          <ClipboardList className="size-5 text-muted-foreground" />
          <span className="flex-1">Import a list of ideas</span>
          <ChevronRight className="size-5 text-muted-foreground" />
        </Link>
        <Link href="/trash" className="flex h-14 items-center gap-3 rounded-2xl border border-border bg-card px-4 font-medium">
          <Trash2 className="size-5 text-muted-foreground" />
          <span className="flex-1">Recently deleted</span>
          <ChevronRight className="size-5 text-muted-foreground" />
        </Link>
        <div className="mt-6">
          <SignOutButton />
        </div>
      </Section>
    </>
  );
}
