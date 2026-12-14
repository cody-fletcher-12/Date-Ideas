import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  back,
  action,
  className,
}: {
  title: React.ReactNode;
  back?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("sticky top-0 z-20 bg-background/90 pt-safe backdrop-blur-md", className)}>
      <div className="mx-auto flex h-14 max-w-xl items-center gap-1 px-2">
        {back ? (
          <Link
            href={back}
            className="inline-flex size-11 items-center justify-center rounded-full text-foreground hover:bg-muted"
            aria-label="Back"
          >
            <ChevronLeft className="size-6" />
          </Link>
        ) : (
          <span className="w-3" />
        )}
        <h1 className="min-w-0 flex-1 truncate font-display text-[1.6rem] leading-none font-semibold">{title}</h1>
        {action && <div className="flex items-center gap-1 pr-1">{action}</div>}
      </div>
    </header>
  );
}
