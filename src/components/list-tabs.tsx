import Link from "next/link";
import { cn } from "@/lib/utils";
import { LIST_LABELS, LISTS, type IdeaList } from "@/lib/filters";

/** Switches between the date jar and the bucket list. Plain links so the choice lives in the URL. */
export function ListTabs({ current, hrefFor, label }: { current: IdeaList; hrefFor: (l: IdeaList) => string; label: string }) {
  return (
    <nav aria-label={label} className="grid grid-cols-2 rounded-xl bg-muted p-1">
      {LISTS.map((l) => (
        <Link
          key={l}
          href={hrefFor(l)}
          replace
          scroll={false}
          aria-current={current === l ? "page" : undefined}
          className={cn(
            "flex h-10 items-center justify-center rounded-lg px-2 text-sm font-semibold transition-colors",
            current === l ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {LIST_LABELS[l]}
        </Link>
      ))}
    </nav>
  );
}
