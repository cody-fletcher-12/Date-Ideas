import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ne } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAllowedEmail } from "@/lib/allowlist";
import { db, schema } from "@/db";

export type AppUser = typeof schema.user.$inferSelect;

/** The signed-in user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return null;
  const u = await db.query.user.findFirst({
    where: (t, { eq }) => eq(t.id, s.user.id),
  });
  return u ?? null;
});

/**
 * Use at the top of every page and Server Action. Redirects signed-out
 * visitors to /login and anyone not in ALLOWED_EMAILS to /denied.
 */
export async function requireUser(): Promise<AppUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!isAllowedEmail(u.email)) redirect("/denied");
  return u;
}

/** The other person on the list (the first other allowed user), if they've signed in yet. */
export const getPartner = cache(async (me: AppUser): Promise<AppUser | null> => {
  const others = await db.query.user.findMany({
    where: (t) => ne(t.id, me.id),
  });
  return others.find((o) => isAllowedEmail(o.email)) ?? null;
});

export function displayNameOf(u: Pick<AppUser, "displayName" | "name"> | null | undefined) {
  if (!u) return "Someone";
  return u.displayName?.trim() || u.name.split(" ")[0] || u.name;
}
