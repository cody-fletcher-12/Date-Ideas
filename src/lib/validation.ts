import { z } from "zod";
import { COST_LEVELS } from "@/lib/constants";
import { SWATCH_KEYS } from "@/lib/palette";
import { LISTS } from "@/lib/filters";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "Enter a full link starting with https://");

export const ideaInput = z.object({
  list: z.enum(LISTS).optional().default("jar"),
  title: z.string().trim().min(1, "Give the idea a name").max(120, "Keep it under 120 characters"),
  categoryIds: z.array(z.uuid()).min(1, "Pick at least one category"),
  description: optionalText(4000),
  costLevel: z
    .enum(COST_LEVELS)
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  estCost: z
    .union([z.string(), z.number()])
    .optional()
    .nullable()
    .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v)))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v < 100000000), "Enter an amount like 40 or 12.50"),
  locationName: optionalText(200),
  address: optionalText(400),
  mapsUrl: optionalUrl,
  linkUrl: optionalUrl,
});
export type IdeaInput = z.input<typeof ideaInput>;

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

export const completionInput = z.object({
  doneOn: isoDate,
  rating: z.number().int().min(1).max(5).nullable().optional().transform((v) => v ?? null),
  notes: optionalText(4000),
});
export type CompletionInput = z.input<typeof completionInput>;

export const categoryInput = z.object({
  name: z.string().trim().min(1, "Give it a name").max(40, "Keep it under 40 characters"),
  emoji: z
    .string()
    .trim()
    .max(16)
    .optional()
    .transform((v) => (v ? v : null)),
  color: z.enum(SWATCH_KEYS),
});
export type CategoryInput = z.input<typeof categoryInput>;

/** Accepts common phone formats and stores E.164 (+14165550123). Assumes North America for 10-digit numbers. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[^\d]/g, "");
  if (trimmed.startsWith("+")) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

export const profileInput = z.object({
  displayName: z.string().trim().min(1, "Enter a name").max(40),
  color: z.enum(SWATCH_KEYS),
  phone: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v || !v.trim()) return null;
      const n = normalizePhone(v);
      if (!n) {
        ctx.addIssue({ code: "custom", message: "Enter a number like +1 416 555 0123" });
        return z.NEVER;
      }
      return n;
    }),
});
export type ProfileInput = z.input<typeof profileInput>;

export const DEFAULT_REQUEST_TEMPLATE = `Hey {partner}! I'd love to do "{title}" with you{date}. Are you in? 💕 {link}`;

export const templateInput = z.object({
  template: z.string().trim().min(1, "The message can't be empty").max(500),
});
