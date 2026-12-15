"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { swatchOrDefault } from "@/lib/palette";
import { COST_LABELS, COST_LEVELS, type CostLevel } from "@/lib/constants";
import { ideaInput } from "@/lib/validation";
import { LIST_LABELS, LISTS, type IdeaList } from "@/lib/filters";
import { Segmented } from "@/components/segmented";
import { createIdea, updateIdea } from "@/app/actions/ideas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/field";
import type { CategoryLike } from "@/components/category-chip";

type FormIn = z.input<typeof ideaInput>;
type FormOut = z.output<typeof ideaInput>;

export type IdeaFormValues = {
  list: IdeaList;
  title: string;
  categoryIds: string[];
  description: string;
  costLevel: CostLevel | null;
  estCost: string;
  locationName: string;
  address: string;
  mapsUrl: string;
  linkUrl: string;
};

export const EMPTY_IDEA: IdeaFormValues = {
  list: "jar",
  title: "",
  categoryIds: [],
  description: "",
  costLevel: null,
  estCost: "",
  locationName: "",
  address: "",
  mapsUrl: "",
  linkUrl: "",
};

export function IdeaForm({
  ideaId,
  initial,
  list,
  categories,
}: {
  ideaId?: string;
  initial: IdeaFormValues;
  /** Which list a new idea starts on (overrides initial.list). */
  list?: IdeaList;
  categories: CategoryLike[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [alreadyDone, setAlreadyDone] = useState(false);
  const [showMore, setShowMore] = useState(
    Boolean(initial.locationName || initial.address || initial.mapsUrl || initial.linkUrl || initial.estCost),
  );
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(ideaInput), defaultValues: list ? { ...initial, list } : initial });

  // Validate on the client, then send the raw values; the server parses them again.
  const onSubmit = handleSubmit(() => {
    const values = getValues();
    startTransition(async () => {
      const res = ideaId ? await updateIdea(ideaId, values) : await createIdea(values);
      if (!res.ok) {
        for (const [k, msgs] of Object.entries(res.fieldErrors ?? {})) {
          if (msgs?.[0]) setError(k as keyof FormIn, { message: msgs[0] });
        }
        toast.error(res.error);
        return;
      }
      if (ideaId) {
        toast.success("Saved");
        router.push(`/ideas/${ideaId}`);
      } else {
        toast.success("Idea added");
        router.push(`/ideas/${res.data!.id}${alreadyDone ? "?log=1" : ""}`);
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Controller
        control={control}
        name="list"
        render={({ field }) => (
          <div className="space-y-2">
            <Segmented
              label="Which list?"
              value={(field.value ?? "jar") as IdeaList}
              onChange={field.onChange}
              options={LISTS.map((l) => ({ value: l, label: LIST_LABELS[l] }))}
            />
            <p className="text-sm text-muted-foreground">
              {field.value === "bucket"
                ? "Big plans: getaways, trips, once-in-a-while things."
                : "Everyday dates you could do any week."}
            </p>
          </div>
        )}
      />

      <Field id="title" label="What's the idea?" error={errors.title?.message}>
        <Input
          id="title"
          autoFocus={!ideaId}
          autoComplete="off"
          enterKeyHint="next"
          placeholder="Sunset picnic at the bluffs"
          aria-invalid={!!errors.title}
          className="h-12 bg-card font-display text-lg"
          {...register("title")}
        />
      </Field>

      <Controller
        control={control}
        name="categoryIds"
        render={({ field }) => (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Categories</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const on = field.value.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    data-swatch={swatchOrDefault(c.color)}
                    onClick={() => field.onChange(on ? field.value.filter((v) => v !== c.id) : [...field.value, c.id])}
                    className={cn(
                      "inline-flex h-11 items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-semibold transition-colors",
                      on
                        ? "border-[var(--sw)] bg-[var(--sw-bg)] text-[var(--sw-fg)]"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {on ? <Check className="size-4" strokeWidth={3} /> : c.emoji && <span aria-hidden="true">{c.emoji}</span>}
                    {c.name}
                  </button>
                );
              })}
            </div>
            {errors.categoryIds ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {errors.categoryIds.message}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pick one or more.{" "}
                <Link href="/settings#categories" className="font-medium text-foreground underline">
                  Edit categories
                </Link>
              </p>
            )}
          </fieldset>
        )}
      />

      <Controller
        control={control}
        name="costLevel"
        render={({ field }) => (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">
              Cost <span className="font-normal text-muted-foreground">(optional)</span>
            </legend>
            <div className="grid grid-cols-4 gap-2">
              {COST_LEVELS.map((level) => {
                const on = field.value === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={on}
                    onClick={() => field.onChange(on ? null : level)}
                    className={cn(
                      "h-11 rounded-xl border text-sm font-semibold transition-colors",
                      on
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {COST_LABELS[level]}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      />

      <Field id="description" label="Notes" optional error={errors.description?.message}>
        <Textarea
          id="description"
          rows={3}
          placeholder="Why it sounds fun, what to bring, best time to go…"
          className="bg-card text-base"
          {...register("description")}
        />
      </Field>

      {showMore ? (
        <div className="space-y-6">
          <Field id="locationName" label="Place" optional error={errors.locationName?.message}>
            <Input id="locationName" placeholder="Name of the spot" className="bg-card" {...register("locationName")} />
          </Field>
          <Field id="address" label="Address" optional error={errors.address?.message}>
            <Input id="address" autoComplete="street-address" className="bg-card" {...register("address")} />
          </Field>
          <Field
            id="mapsUrl"
            label="Google Maps link"
            optional
            hint="Share the place from Maps and paste the link."
            error={errors.mapsUrl?.message}
          >
            <Input id="mapsUrl" type="url" inputMode="url" placeholder="https://maps.app.goo.gl/…" className="bg-card" {...register("mapsUrl")} />
          </Field>
          <Field id="linkUrl" label="Website or link" optional error={errors.linkUrl?.message}>
            <Input id="linkUrl" type="url" inputMode="url" placeholder="https://" className="bg-card" {...register("linkUrl")} />
          </Field>
          <Field id="estCost" label="Estimated cost" optional hint="Roughly, for the two of you." error={errors.estCost?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground">$</span>
              <Input id="estCost" inputMode="decimal" placeholder="40" className="bg-card pl-7 tabular" {...register("estCost")} />
            </div>
          </Field>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowMore(true)}
          className="h-11 text-[15px] font-semibold text-primary underline-offset-4 hover:underline"
        >
          + Add place, links and price
        </button>
      )}

      {!ideaId && (
        <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
          <input
            type="checkbox"
            checked={alreadyDone}
            onChange={(e) => setAlreadyDone(e.target.checked)}
            className="size-5 shrink-0 accent-[var(--primary)]"
          />
          <span>
            <span className="block font-semibold">We&apos;ve already done this</span>
            <span className="block text-sm text-muted-foreground">Next you&apos;ll pick when you went, add stars, notes and photos.</span>
          </span>
        </label>
      )}

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 bg-gradient-to-t from-background from-70% to-transparent px-4 pt-4 pb-4">
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Saving…" : ideaId ? "Save changes" : alreadyDone ? "Add and log the date" : "Add idea"}
        </Button>
      </div>
    </form>
  );
}
