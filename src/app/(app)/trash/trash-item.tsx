"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteForever, restoreIdea } from "@/app/actions/ideas";

export function TrashItem({ id, title, daysLeft }: { id: string; title: string; daysLeft: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <li className="flex items-center gap-2 py-2 pr-2 pl-4">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground tabular">
          {daysLeft === 1 ? "1 day left" : `${daysLeft} days left`}
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Delete “${title}” forever? This can't be undone.`)) return;
          startTransition(async () => {
            await deleteForever(id);
            router.refresh();
          });
        }}
      >
        Delete now
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await restoreIdea(id);
            toast.success("Restored to the list");
            router.refresh();
          })
        }
      >
        Restore
      </Button>
    </li>
  );
}
