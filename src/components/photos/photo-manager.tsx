"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadPresigned } from "@vercel/blob/client";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { resizeImage } from "@/lib/resize-image";
import { attachPhoto, deletePhoto } from "@/app/actions/photos";
import { PhotoGrid } from "@/components/photos/photo-grid";

type PhotoLike = { id: string; blobUrl: string; width: number | null; height: number | null };

export function PhotoManager({
  ideaId,
  completionId,
  photos,
  compact,
  addOnly,
  addLabel,
  onUploaded,
  onRemoved,
}: {
  ideaId: string;
  completionId: string | null;
  photos: PhotoLike[];
  compact?: boolean;
  /** Only show the add button (the photos are shown elsewhere). */
  addOnly?: boolean;
  addLabel?: string;
  onUploaded?: (photo: PhotoLike) => void;
  onRemoved?: (id: string) => void;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [, startTransition] = useTransition();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 10);
    setUploading(list.length);
    let failed = 0;
    let reason = "";
    for (const file of list) {
      try {
        const { blob, width, height } = await resizeImage(file);
        const name = `ideas/${ideaId}/${completionId ?? "idea"}.jpg`;
        const res = await uploadPresigned(name, blob, {
          access: "public",
          handleUploadUrl: "/api/photos/upload",
          contentType: "image/jpeg",
        });
        const saved = await attachPhoto({ ideaId, completionId, url: res.url, width, height });
        if (!saved.ok) {
          failed++;
          reason = saved.error;
        }
        else onUploaded?.({ id: saved.data!.id, blobUrl: res.url, width, height });
      } catch (err) {
        console.error(err);
        failed++;
        reason = err instanceof Error ? err.message : String(err);
      }
      setUploading((n) => n - 1);
    }
    if (input.current) input.current.value = "";
    if (failed) {
      const what = failed === list.length ? "Upload didn't work." : `${failed} photo(s) didn't upload.`;
      // Show the underlying reason so setup problems (e.g. no Blob store) are easy to spot.
      toast.error(what, { description: reason ? reason.replace(/^Vercel Blob: /, "").slice(0, 200) : "Check your connection and try again.", duration: 10000 });
    }
    startTransition(() => router.refresh());
  }

  function remove(id: string) {
    if (!window.confirm("Delete this photo? This can't be undone.")) return;
    startTransition(async () => {
      await deletePhoto(id);
      onRemoved?.(id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      {!addOnly && photos.length > 0 && (
        <PhotoGrid
          photos={photos}
          renderAction={(p) => (
            <button
              type="button"
              onClick={() => remove(p.id)}
              className="absolute top-1.5 right-1.5 flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
              aria-label="Delete photo"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        />
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => onFiles(e.target.files)}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={uploading > 0}
        className={
          compact
            ? "inline-flex h-11 items-center gap-2 rounded-xl border border-dashed border-input px-4 text-sm font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
            : "flex h-20 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input text-[15px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
        }
      >
        {uploading > 0 ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
        {uploading > 0 ? `Uploading ${uploading}…` : (addLabel ?? (photos.length ? "Add more photos" : "Add photos"))}
      </button>
    </div>
  );
}
