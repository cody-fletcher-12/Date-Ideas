/** List or grid layout for the Jar and Memories pages, remembered per device in a cookie. */
export type ViewMode = "list" | "grid";
export type ViewPage = "jar" | "memories";

export const VIEW_COOKIE: Record<ViewPage, string> = {
  jar: "view-jar",
  memories: "view-memories",
};

export function parseViewMode(value: string | undefined | null): ViewMode {
  return value === "grid" ? "grid" : "list";
}

/** Browser only: remember the choice on this device for a year. */
export function saveViewMode(page: ViewPage, mode: ViewMode) {
  document.cookie = `${VIEW_COOKIE[page]}=${mode}; path=/; max-age=31536000; samesite=lax`;
}
