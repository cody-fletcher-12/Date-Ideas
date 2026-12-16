"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Rows3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { saveViewMode, type ViewMode, type ViewPage } from "@/lib/view-mode";

const OPTIONS: { value: ViewMode; label: string; Icon: typeof Rows3 }[] = [
  { value: "list", label: "List view", Icon: Rows3 },
  { value: "grid", label: "Grid view", Icon: LayoutGrid },
];

/** Switches a page between list and grid. The choice is saved in a cookie so this device remembers it. */
export function ViewToggle({ page, value }: { page: ViewPage; value: ViewMode }) {
  const router = useRouter();
  const [shown, setShown] = useOptimistic(value);
  const [, startTransition] = useTransition();

  function choose(next: ViewMode) {
    if (next === shown) return;
    saveViewMode(page, next);
    startTransition(() => {
      setShown(next);
      router.refresh();
    });
  }

  return (
    <div role="radiogroup" aria-label="Layout" className="flex shrink-0 rounded-xl bg-muted p-0.5">
      {OPTIONS.map(({ value: v, label, Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={shown === v}
          aria-label={label}
          title={label}
          onClick={() => choose(v)}
          className={cn(
            "flex size-11 items-center justify-center rounded-[0.6rem] transition-colors",
            shown === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-[1.15rem]" />
        </button>
      ))}
    </div>
  );
}
