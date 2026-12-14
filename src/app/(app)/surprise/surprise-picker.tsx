"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Dices, MapPin, MessageCircleHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryChip, type CategoryLike } from "@/components/category-chip";
import { RequestSheet } from "@/components/ideas/request-sheet";
import { cn } from "@/lib/utils";

type Candidate = {
  id: string;
  title: string;
  locationName: string | null;
  coverUrl: string | null;
  doneCount: number;
  categories: CategoryLike[];
};

const SPIN_STEPS = 9;

export function SurprisePicker({
  candidates,
  filterSummary,
  listHref,
  filtered,
  request,
}: {
  candidates: Candidate[];
  filterSummary: string[];
  listHref: string;
  filtered: boolean;
  request: { partnerName: string | null; partnerPhone: string | null; template: string | null };
}) {
  const [index, setIndex] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [reqKey, setReqKey] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const lastPick = useRef<number | null>(null);

  const roll = useCallback(() => {
    if (!candidates.length) return;
    window.clearTimeout(timer.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Final pick avoids repeating the previous one when there's a choice.
    let final = Math.floor(Math.random() * candidates.length);
    if (candidates.length > 1 && final === lastPick.current) final = (final + 1) % candidates.length;
    lastPick.current = final;
    if (reduced || candidates.length === 1) {
      setIndex(final);
      return;
    }
    setSpinning(true);
    let step = 0;
    const tick = () => {
      step++;
      if (step >= SPIN_STEPS) {
        setIndex(final);
        setSpinning(false);
        return;
      }
      setIndex(Math.floor(Math.random() * candidates.length));
      // Slow down towards the end, like a wheel settling.
      timer.current = window.setTimeout(tick, 45 + step * step * 6);
    };
    tick();
  }, [candidates]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!candidates.length) {
    return (
      <div className="mt-6 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
        <Dices className="mx-auto size-10 text-muted-foreground" />
        <p className="mt-4 font-display text-xl font-semibold">Nothing to pick from</p>
        <p className="mt-2 text-[15px] text-muted-foreground">
          {filtered ? "No ideas match the filters you have on." : "Add a few ideas first, then let fate decide."}
        </p>
        <Button asChild variant="outline" className="mt-6 bg-card">
          <Link href={filtered ? "/" : "/ideas/new"}>{filtered ? "Clear filters" : "Add an idea"}</Link>
        </Button>
      </div>
    );
  }

  const pick = index !== null ? candidates[index] : null;

  return (
    <div className="space-y-5 pt-2">
      <p className="text-[15px] text-muted-foreground">
        Picking from{" "}
        <span className="font-semibold text-foreground tabular">
          {candidates.length} {candidates.length === 1 ? "idea" : "ideas"}
        </span>
        {filterSummary.length > 0 ? <>: {filterSummary.join(", ")}.</> : "."}{" "}
        <Link href={listHref} className="font-medium text-foreground underline">
          Change
        </Link>
      </p>

      <div
        aria-live="polite"
        className={cn(
          "relative flex min-h-72 flex-col justify-end overflow-hidden rounded-3xl p-6 transition-colors duration-300",
          pick ? "bg-card shadow-[0_2px_4px_oklch(0.3_0.04_45/0.06),0_18px_40px_-18px_oklch(0.4_0.1_30/0.35)] dark:shadow-none" : "bg-accent",
          pick && "border border-border",
        )}
      >
        {pick?.coverUrl && !spinning && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pick.coverUrl} alt="" className="absolute inset-x-0 top-0 h-40 w-full object-cover" />
        )}
        {pick ? (
          <div className={cn("relative transition-[filter,opacity] duration-150", spinning && "opacity-60 blur-[1.5px]")}>
            <div className="flex flex-wrap gap-1.5">
              {pick.categories.map((c) => (
                <CategoryChip key={c.id} category={c} />
              ))}
            </div>
            <p className="mt-3 font-display text-[2rem] leading-[1.08] font-semibold text-balance">{pick.title}</p>
            {pick.locationName && (
              <p className="mt-2 flex items-center gap-1 text-muted-foreground">
                <MapPin className="size-4" /> {pick.locationName}
              </p>
            )}
            {!spinning && pick.doneCount > 0 && (
              <p className="mt-2 text-sm text-muted-foreground">
                You&apos;ve done this {pick.doneCount === 1 ? "once" : `${pick.doneCount} times`}. Worth a repeat?
              </p>
            )}
          </div>
        ) : (
          <div className="text-accent-foreground">
            <p className="font-display text-[2rem] leading-[1.08] font-semibold text-balance">Can&apos;t decide?</p>
            <p className="mt-2 text-[15px] opacity-85">Tap the button and we&apos;ll pick one of your ideas for you.</p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Button size="lg" className="w-full" onClick={roll} disabled={spinning}>
          <Dices className={cn(spinning && "animate-spin")} />
          {pick ? "Pick another" : "Pick a date for us"}
        </Button>
        {pick && !spinning && (
          <div className="grid grid-cols-2 gap-2">
            <Button asChild size="lg" variant="outline" className="bg-card">
              <Link href={`/ideas/${pick.id}`}>
                See idea <ArrowRight />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="bg-card"
              onClick={() => {
                setReqKey((k) => k + 1);
                setReqOpen(true);
              }}
            >
              <MessageCircleHeart />
              Request it
            </Button>
          </div>
        )}
      </div>
      {pick && (
        <RequestSheet key={reqKey} open={reqOpen} onOpenChange={setReqOpen} ideaId={pick.id} ideaTitle={pick.title} {...request} />
      )}
    </div>
  );
}
