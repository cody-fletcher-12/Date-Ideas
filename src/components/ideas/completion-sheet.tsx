"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/field";
import { StarRating } from "@/components/ideas/star-rating";
import { PhotoManager } from "@/components/photos/photo-manager";
import { addCompletion, updateCompletion } from "@/app/actions/completions";
import { todayLocalIso } from "@/lib/dates";

export type CompletionValues = { id?: string; doneOn: string; rating: number | null; notes: string };

export function CompletionSheet({
  open,
  onOpenChange,
  ideaId,
  ideaTitle,
  initial,
  timesDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  ideaId: string;
  ideaTitle: string;
  initial?: CompletionValues;
  timesDone: number;
}) {
  const router = useRouter();
  const editing = Boolean(initial?.id);
  const [doneOn, setDoneOn] = useState(initial?.doneOn ?? "");
  const [rating, setRating] = useState<number | null>(initial?.rating ?? null);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [newPhotos, setNewPhotos] = useState<{ id: string; blobUrl: string; width: number | null; height: number | null }[]>([]);
  const [pending, startTransition] = useTransition();

  function reset() {
    setDoneOn(initial?.doneOn ?? todayLocalIso());
    setRating(initial?.rating ?? null);
    setNotes(initial?.notes ?? "");
    setError(null);
    setSavedId(null);
  }

  function handleOpenChange(o: boolean) {
    if (o) reset();
    onOpenChange(o);
  }

  // Default the date when opened (todayLocalIso must run on the client).
  if (open && !doneOn) setDoneOn(todayLocalIso());

  function save() {
    if (!doneOn) {
      setError("Pick the date you went");
      return;
    }
    startTransition(async () => {
      const values = { doneOn, rating, notes };
      const res = editing ? await updateCompletion(initial!.id!, values) : await addCompletion(ideaId, values);
      if (!res.ok) {
        setError(res.fieldErrors?.doneOn?.[0] ?? res.error);
        return;
      }
      router.refresh();
      if (editing) {
        toast.success("Updated");
        onOpenChange(false);
      } else {
        toast.success(timesDone > 0 ? "Done again! Added to your history." : "Marked as done 🎉");
        setSavedId((res.data as { id: string }).id);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom">
        {savedId ? (
          <>
            <SheetHeader>
              <SheetTitle className="font-display text-2xl">Any photos from the date?</SheetTitle>
              <SheetDescription>They&apos;ll show in the history for {ideaTitle}.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <PhotoManager
                ideaId={ideaId}
                completionId={savedId}
                photos={newPhotos}
                onUploaded={(p) => setNewPhotos((list) => [...list, p])}
                onRemoved={(id) => setNewPhotos((list) => list.filter((p) => p.id !== id))}
              />
              <p className="mt-2 text-sm text-muted-foreground">They&apos;ll also show up in Memories.</p>
            </div>
            <SheetFooter>
              <Button size="lg" variant="secondary" onClick={() => onOpenChange(false)}>
                {newPhotos.length ? "Done" : "Skip for now"}
              </Button>
            </SheetFooter>
          </>
        ) : (
          <>
            <SheetHeader>
              <SheetTitle className="font-display text-2xl">
                {editing ? "Edit this date" : timesDone > 0 ? "Did it again?" : "How was it?"}
              </SheetTitle>
              <SheetDescription className="line-clamp-1">{ideaTitle}</SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-4">
              <Field id="doneOn" label="When did you go?" error={error ?? undefined}>
                <Input
                  id="doneOn"
                  type="date"
                  value={doneOn}
                  max={todayLocalIso()}
                  onChange={(e) => setDoneOn(e.target.value)}
                  className="bg-card"
                />
              </Field>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">
                  Rating <span className="font-normal text-muted-foreground">(optional)</span>
                </p>
                <StarRating value={rating} onChange={setRating} />
              </div>
              <Field id="notes" label="Notes" optional>
                <Textarea
                  id="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Best part, what to order next time…"
                  className="bg-card text-base"
                />
              </Field>
            </div>
            <SheetFooter>
              <Button size="lg" onClick={save} disabled={pending}>
                {pending ? "Saving…" : editing ? "Save" : "Mark as done"}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
