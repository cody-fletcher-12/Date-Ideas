"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type PhotoLike = { id: string; blobUrl: string; width: number | null; height: number | null };

/** Swipeable photo strip (scroll-snap). Tap a photo to see it full size. */
export function PhotoCarousel({ photos, label }: { photos: PhotoLike[]; label: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<PhotoLike | null>(null);

  function onScroll() {
    const el = strip.current;
    if (!el) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }

  return (
    <div className="relative">
      <div
        ref={strip}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label={`Photos from ${label}`}
        role="group"
      >
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setOpen(p)}
            className="aspect-[4/5] w-full shrink-0 snap-center bg-muted"
            aria-label={`Photo ${i + 1} of ${photos.length}, view full size`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.blobUrl} alt="" loading="lazy" className="size-full object-cover" />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
          {photos.map((p, i) => (
            <span
              key={p.id}
              className={cn(
                "h-1.5 rounded-full bg-white shadow-[0_0_2px_rgb(0_0_0/0.5)] transition-all duration-200",
                i === index ? "w-4 opacity-100" : "w-1.5 opacity-60",
              )}
            />
          ))}
        </div>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent showCloseButton={false} className="max-w-[calc(100vw-1rem)] border-0 bg-transparent p-0 shadow-none sm:max-w-2xl">
          <DialogTitle className="sr-only">Photo from {label}</DialogTitle>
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
    </div>
  );
}
