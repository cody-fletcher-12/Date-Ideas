"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser, getPartner } from "@/lib/session";
import { normalizePhone, profileInput, templateInput, type ProfileInput } from "@/lib/validation";
import { fieldErrors, type ActionResult } from "@/lib/action-result";

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };
  await db.update(schema.user).set(parsed.data).where(eq(schema.user.id, me.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateRequestTemplate(template: string): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = templateInput.safeParse({ template });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields", fieldErrors: fieldErrors(parsed.error) };
  await db.update(schema.user).set({ requestTemplate: parsed.data.template }).where(eq(schema.user.id, me.id));
  revalidatePath("/settings");
  return { ok: true };
}

/** Either person can fill in the other's number, so "Request this date" works before they've done it themselves. */
export async function updatePartnerPhone(phone: string): Promise<ActionResult> {
  const me = await requireUser();
  const partner = await getPartner(me);
  if (!partner) return { ok: false, error: "Your partner hasn't signed in yet" };
  const n = phone.trim() ? normalizePhone(phone) : null;
  if (phone.trim() && !n) return { ok: false, error: "Enter a number like +1 416 555 0123", fieldErrors: { phone: ["Enter a number like +1 416 555 0123"] } };
  await db.update(schema.user).set({ phone: n }).where(eq(schema.user.id, partner.id));
  revalidatePath("/", "layout");
  return { ok: true };
}
