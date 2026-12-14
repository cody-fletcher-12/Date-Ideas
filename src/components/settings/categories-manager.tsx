"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { CategoryChip } from "@/components/category-chip";
import { SwatchPicker } from "@/components/settings/swatch-picker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { createCategory, deleteCategory, moveCategory, updateCategory } from "@/app/actions/categories";
import { swatchOrDefault, type SwatchKey } from "@/lib/palette";

type Cat = { id: string; name: string; emoji: string | null; color: string | null; ideaCount: number };

export function CategoriesManager({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Cat | null>(null);
  const [pending, startTransition] = useTransition();

  function move(id: string, dir: "up" | "down") {
    startTransition(async () => {
      await moveCategory(id, dir);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {categories.map((c, i) =>
          editing === c.id ? (
            <li key={c.id} className="p-4">
              <CategoryEditor
                initial={c}
                onDone={() => {
                  setEditing(null);
                  router.refresh();
                }}
                onCancel={() => setEditing(null)}
              />
            </li>
          ) : (
            <li key={c.id} className="flex items-center gap-1 py-1.5 pr-1.5 pl-4">
              <div className="min-w-0 flex-1">
                <CategoryChip category={c} size="md" />
                <span className="ml-2 text-sm text-muted-foreground tabular">{c.ideaCount}</span>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Move ${c.name} up`} disabled={i === 0 || pending} onClick={() => move(c.id, "up")}>
                <ChevronUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${c.name} down`}
                disabled={i === categories.length - 1 || pending}
                onClick={() => move(c.id, "down")}
              >
                <ChevronDown />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c.id)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${c.name}`} className="text-destructive" onClick={() => setConfirmDelete(c)}>
                <Trash2 />
              </Button>
            </li>
          ),
        )}
        {editing === "new" && (
          <li className="p-4">
            <CategoryEditor
              onDone={() => {
                setEditing(null);
                router.refresh();
              }}
              onCancel={() => setEditing(null)}
            />
          </li>
        )}
      </ul>
      {editing !== "new" && (
        <Button variant="outline" className="w-full bg-card" onClick={() => setEditing("new")}>
          <Plus />
          New category
        </Button>
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{confirmDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.ideaCount
                ? `It comes off ${confirmDelete.ideaCount} ${confirmDelete.ideaCount === 1 ? "idea" : "ideas"}. The ideas themselves stay.`
                : "No ideas use it."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() =>
                startTransition(async () => {
                  if (!confirmDelete) return;
                  await deleteCategory(confirmDelete.id);
                  toast.success("Category deleted");
                  setConfirmDelete(null);
                  router.refresh();
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoryEditor({ initial, onDone, onCancel }: { initial?: Cat; onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? "");
  const [color, setColor] = useState<SwatchKey>(swatchOrDefault(initial?.color, "sage"));
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const values = { name, emoji, color };
      const res = initial ? await updateCategory(initial.id, values) : await createCategory(values);
      if (!res.ok) {
        setError(res.fieldErrors?.name?.[0] ?? res.error);
        return;
      }
      toast.success(initial ? "Category saved" : "Category added");
      onDone();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[4.5rem_1fr] gap-2">
        <Field id={`emoji-${initial?.id ?? "new"}`} label="Emoji">
          <Input
            id={`emoji-${initial?.id ?? "new"}`}
            value={emoji}
            onChange={(e) => setEmoji(Array.from(e.target.value).slice(-2).join(""))}
            placeholder="🎉"
            className="bg-background text-center text-xl"
          />
        </Field>
        <Field id={`name-${initial?.id ?? "new"}`} label="Name" error={error}>
          <Input
            id={`name-${initial?.id ?? "new"}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            placeholder="Day trip"
            className="bg-background"
          />
        </Field>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-semibold">Colour</p>
        <SwatchPicker label="Category colour" value={color} onChange={setColor} />
      </div>
      <div className="flex items-center gap-2">
        <CategoryChip category={{ id: "preview", name: name || "Preview", emoji: emoji || null, color }} size="md" />
        <span className="flex-1" />
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}
