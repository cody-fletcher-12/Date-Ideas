import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { IdeaList } from "@/lib/filters";

export function ClearFiltersLink({ list }: { list: IdeaList }) {
  return (
    <Button asChild variant="outline" className="mt-5">
      <Link href={list === "bucket" ? "/?list=bucket" : "/"} replace scroll={false}>
        Clear filters
      </Link>
    </Button>
  );
}
