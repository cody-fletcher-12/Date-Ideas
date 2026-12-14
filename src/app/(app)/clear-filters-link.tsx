import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ClearFiltersLink() {
  return (
    <Button asChild variant="outline" className="mt-5">
      <Link href="/" replace scroll={false}>
        Clear filters
      </Link>
    </Button>
  );
}
