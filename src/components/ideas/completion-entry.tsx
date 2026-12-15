"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { CompletionSheet } from "@/components/ideas/completion-sheet";
import { PhotoManager } from "@/components/photos/photo-manager";
import { deleteCompletion } from "@/app/actions/completions";

type PhotoLike = { id: string; blobUrl: string; width: number | null; height: number | null };

export function CompletionEntryControls({
  ideaId,
  ideaTitle,
  completion,
  photos,
}: {
  ideaId: string;
  ideaTitle: string;
  completion: { id: string; doneOn: string; rating: number | null; notes: string | null };
  photos: PhotoLike[];
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editKey, setEditKey] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <div className="relative">
        <Button variant="ghost" size="icon" aria-label="Edit this entry" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <MoreHorizontal />
        </Button>
      </div>
      {!menu && (
        <div className="col-span-full mt-3">
          <PhotoManager
            ideaId={ideaId}
            completionId={completion.id}
            photos={photos}
            compact
            addOnly
            addLabel={photos.length ? "Add more photos" : "Add photos from this date"}
          />
        </div>
      )}
      {menu && (
        <div className="col-span-full mt-2 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            className="bg-card"
            onClick={() => {
              setEditKey((k) => k + 1);
              setEditOpen(true);
            }}
          >
            <Pencil />
            Edit
          </Button>
          <Button size="sm" variant="outline" className="bg-card text-destructive" onClick={() => setConfirm(true)}>
            <Trash2 />
            Remove
          </Button>
          {photos.length > 0 && (
            <div className="w-full pt-1">
              <p className="mb-1.5 text-sm font-semibold">Photos from this date</p>
              <PhotoManager ideaId={ideaId} completionId={completion.id} photos={photos} compact addLabel="Add more" />
            </div>
          )}
        </div>
      )}
      <CompletionSheet
        key={editKey}
        open={editOpen}
        onOpenChange={setEditOpen}
        ideaId={ideaId}
        ideaTitle={ideaTitle}
        timesDone={1}
        initial={{ id: completion.id, doneOn: completion.doneOn, rating: completion.rating, notes: completion.notes ?? "" }}
      />
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this date from the history?</AlertDialogTitle>
            <AlertDialogDescription>Its rating, notes and photos will be deleted. The idea stays on the list.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() =>
                startTransition(async () => {
                  await deleteCompletion(completion.id);
                  toast.success("Removed from history");
                  setMenu(false);
                  router.refresh();
                })
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
