"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { SWATCHES, type SwatchKey } from "@/lib/palette";

export function SwatchPicker({ value, onChange, label }: { value: SwatchKey; onChange: (k: SwatchKey) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
      {SWATCHES.map((s) => (
        <button
          key={s.key}
          type="button"
          role="radio"
          aria-checked={value === s.key}
          aria-label={s.label}
          data-swatch={s.key}
          onClick={() => onChange(s.key)}
          className="flex size-11 items-center justify-center rounded-full"
        >
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-full bg-[var(--sw)] text-white transition-transform",
              value === s.key && "scale-110 ring-2 ring-[var(--sw)] ring-offset-2 ring-offset-background",
            )}
          >
            {value === s.key && <Check className="size-4" strokeWidth={3} />}
          </span>
        </button>
      ))}
    </div>
  );
}
