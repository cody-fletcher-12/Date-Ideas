import "server-only";
import { cookies } from "next/headers";
import { VIEW_COOKIE, parseViewMode, type ViewMode, type ViewPage } from "@/lib/view-mode";

export async function getViewMode(page: ViewPage): Promise<ViewMode> {
  return parseViewMode((await cookies()).get(VIEW_COOKIE[page])?.value);
}
