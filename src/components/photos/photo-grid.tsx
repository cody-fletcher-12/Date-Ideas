"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type PhotoLike = { id: string; blobUrl: string; width: number | null; height: number | null };

/** 3-up square grid on phones; tap to view full size. */
export function PhotoGrid({
  photos,
  renderAction,
  className,
}: {
  photos: PhotoLike[];
  renderAction?: (p: PhotoLike) => React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState<PhotoLike | null>(null);
  return (
    <>
      <ul className={cn("grid grid-cols-3 gap-1.5", className)}>
        {photos.map((p) => (
          <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
            <button type="button" className="size-full" onClick={() => setOpen(p)} aria-label="View photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.blobUrl} alt="" loading="lazy" className="size-full object-cover" />
            </button>
            {renderAction?.(p)}
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent showCloseButton={false} className="max-w-[calc(100vw-1rem)] border-0 bg-transparent p-0 shadow-none sm:max-w-2xl">
          <DialogTitle className="sr-only">Photo</DialogTitle>
          {open && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={open.blobUrl} alt="" className="max-h-[85dvh] w-full rounded-2xl object-contain" />
          )}
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="mx-auto flex size-12 items-center justify-center rounded-full bg-black/60 text-white"
            aria-label="Close photo"
          >
            <X className="size-5" />
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
