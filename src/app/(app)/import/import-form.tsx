"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardPaste } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { swatchOrDefault } from "@/lib/palette";
import { normalizeTitle, parseImport } from "@/lib/import";
import { importIdeas } from "@/app/actions/import";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CategoryChip, type CategoryLike } from "@/components/category-chip";

type Row = {
  key: number;
  title: string;
  categoryIds: string[];
  newCategories: string[];
  duplicate: boolean;
  include: boolean;
};

export function ImportForm({ categories, existingTitles }: { categories: CategoryLike[]; existingTitles: string[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [defaults, setDefaults] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [pending, startTransition] = useTransition();

  const catByName = useMemo(() => new Map(categories.map((c) => [c.name.toLowerCase(), c])), [categories]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  function preview() {
    const existing = new Set(existingTitles.map(normalizeTitle));
    const seen = new Set<string>();
    const parsed = parseImport(text);
    setRows(
      parsed.map((p, i) => {
        const key = normalizeTitle(p.title);
        const duplicate = existing.has(key) || seen.has(key);
        seen.add(key);
        const match = p.category ? catByName.get(p.category.toLowerCase()) : undefined;
        return {
          key: i,
          title: p.title,
          categoryIds: match ? [match.id] : p.category ? [] : defaults,
          newCategories: p.category && !match ? [p.category] : [],
          duplicate,
          include: !duplicate,
        };
      }),
    );
  }

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText((t) => (t ? `${t}\n${clip}` : clip));
    } catch {
      toast.error("Couldn't read the clipboard. Long-press the box and choose Paste instead.");
    }
  }

  const chosen = rows?.filter((r) => r.include) ?? [];
  const missingCategory = chosen.filter((r) => r.categoryIds.length + r.newCategories.length === 0).length;
  const newCats = Array.from(new Set(chosen.flatMap((r) => r.newCategories)));

  function save() {
    startTransition(async () => {
      const res = await importIdeas(chosen.map(({ title, categoryIds, newCategories }) => ({ title, categoryIds, newCategories })));
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const { added, skipped } = res.data!;
      toast.success(`Added ${added} ${added === 1 ? "idea" : "ideas"} to the jar${skipped ? ` (${skipped} already there)` : ""}`);
      router.push("/");
    });
  }

  if (!rows) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-[15px] text-muted-foreground">
            Copy your list from Notes and paste it below, one idea per line. Bullets and checkboxes are cleaned up for you. A line like{" "}
            <span className="font-semibold text-foreground">Food spot:</span> puts the ideas under it in that category.
          </p>
          <label htmlFor="import-text" className="sr-only">
            Your list
          </label>
          <Textarea
            id="import-text"
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Food spot:\n- Ramen at Kinton\n- Taco crawl on Augusta\n\nActivity:\n- Pottery class"}
            className="bg-card font-mono text-[15px]"
          />
          <Button variant="ghost" size="sm" onClick={pasteFromClipboard}>
            <ClipboardPaste />
            Paste from clipboard
          </Button>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Category for lines without a heading</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const on = defaults.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  data-swatch={swatchOrDefault(c.color)}
                  onClick={() => setDefaults((d) => (on ? d.filter((x) => x !== c.id) : [...d, c.id]))}
                  className={cn(
                    "inline-flex h-11 items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-semibold transition-colors",
                    on ? "border-[var(--sw)] bg-[var(--sw-bg)] text-[var(--sw-fg)]" : "border-border bg-card text-muted-foreground",
                  )}
                >
                  {on ? <Check className="size-4" strokeWidth={3} /> : c.emoji && <span aria-hidden="true">{c.emoji}</span>}
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Button size="lg" className="w-full" disabled={!text.trim()} onClick={preview}>
          Review ideas
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-[15px] text-muted-foreground">
        <span className="font-semibold text-foreground tabular">{chosen.length}</span> of {rows.length} ready to add. Untick anything you don&apos;t
        want.
        {newCats.length > 0 && <> New categories will be made for: {newCats.join(", ")}.</>}
      </p>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {rows.map((r) => (
          <li key={r.key}>
            <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
              <input
                type="checkbox"
                checked={r.include}
                onChange={(e) => setRows((rs) => rs!.map((x) => (x.key === r.key ? { ...x, include: e.target.checked } : x)))}
                className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
              />
              <span className="min-w-0 flex-1">
                <span className={cn("block font-semibold", !r.include && "text-muted-foreground line-through")}>{r.title}</span>
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.categoryIds.map((id) => catById.get(id)).filter((c) => !!c).map((c) => (
                    <CategoryChip key={c.id} category={c} />
                  ))}
                  {r.newCategories.map((n) => (
                    <span key={n} className="inline-flex h-6 items-center rounded-full border border-dashed border-input px-2.5 text-xs font-medium">
                      New: {n}
                    </span>
                  ))}
                  {r.categoryIds.length + r.newCategories.length === 0 && (
                    <span className="text-xs font-semibold text-destructive">No category yet</span>
                  )}
                  {r.duplicate && <span className="text-xs font-medium text-muted-foreground">Already in the jar</span>}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {missingCategory > 0 && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {missingCategory} {missingCategory === 1 ? "idea has" : "ideas have"} no category. Go back and pick a category for lines without a heading,
          or untick them.
        </p>
      )}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 flex gap-2 bg-gradient-to-t from-background from-70% to-transparent px-4 pt-4 pb-4">
        <Button variant="outline" size="lg" className="bg-card" onClick={() => setRows(null)}>
          Back
        </Button>
        <Button size="lg" className="flex-1" disabled={pending || chosen.length === 0 || missingCategory > 0} onClick={save}>
          {pending ? "Adding…" : `Add ${chosen.length} ${chosen.length === 1 ? "idea" : "ideas"}`}
        </Button>
      </div>
    </div>
  );
}
