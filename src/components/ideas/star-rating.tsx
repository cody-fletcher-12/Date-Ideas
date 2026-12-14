"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRating({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = (value ?? 0) >= n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(value === n ? null : n)}
            className="flex size-12 items-center justify-center rounded-xl transition-transform active:scale-90"
          >
            <Star
              className={cn("size-8 transition-colors", on ? "text-[var(--swatch-honey)]" : "text-input")}
              fill={on ? "currentColor" : "none"}
              strokeWidth={1.75}
            />
          </button>
        );
      })}
    </div>
  );
}

export function Stars({ value, className }: { value: number | null; className?: string }) {
  if (!value) return null;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn("size-4", n <= value ? "text-[var(--swatch-honey)]" : "text-input")}
          fill={n <= value ? "currentColor" : "none"}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
