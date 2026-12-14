import { cn } from "@/lib/utils";
import { swatchOrDefault } from "@/lib/palette";

export type CategoryLike = { id: string; name: string; emoji: string | null; color: string | null };

export function CategoryChip({ category, size = "sm", className }: { category: CategoryLike; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      data-swatch={swatchOrDefault(category.color)}
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-[var(--sw-bg)] font-medium whitespace-nowrap text-[var(--sw-fg)]",
        size === "sm" ? "h-6 px-2.5 text-xs" : "h-8 px-3 text-sm",
        className,
      )}
    >
      {category.emoji && <span aria-hidden="true">{category.emoji}</span>}
      {category.name}
    </span>
  );
}
