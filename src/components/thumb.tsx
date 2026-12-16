import Image from "next/image";
import { cn } from "@/lib/utils";
import { swatchOrDefault } from "@/lib/palette";
import type { CategoryLike } from "@/components/category-chip";
import { JarIcon } from "@/components/jar-icon";

/**
 * A photo cropped to fill its box, served as a resized copy (next/image) so
 * grids and lists never download the full-size original.
 */
export function Thumb({ src, sizes, className, priority }: { src: string; sizes: string; className?: string; priority?: boolean }) {
  return (
    <span className={cn("relative block overflow-hidden bg-muted", className)}>
      <Image src={src} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
    </span>
  );
}

/** Stand-in for a missing photo: the first category's colour and emoji. */
export function EmojiTile({ category, className, children }: { category: CategoryLike | undefined; className?: string; children?: React.ReactNode }) {
  return (
    <span
      data-swatch={swatchOrDefault(category?.color, "rose")}
      className={cn("relative flex flex-col items-center justify-center gap-1 bg-[var(--sw-bg)] text-[var(--sw-fg)]", className)}
    >
      {category?.emoji ? (
        <span aria-hidden="true" className="text-[2.4rem] leading-none">
          {category.emoji}
        </span>
      ) : (
        <JarIcon className="size-10 opacity-80" />
      )}
      {children}
    </span>
  );
}
