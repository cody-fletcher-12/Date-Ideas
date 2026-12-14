export const COST_LEVELS = ["free", "cheap", "moderate", "splurge"] as const;
export type CostLevel = (typeof COST_LEVELS)[number];

export const COST_LABELS: Record<CostLevel, string> = {
  free: "Free",
  cheap: "Cheap",
  moderate: "Moderate",
  splurge: "Splurge",
};

/** Short visual marker for cards: "Free", "$", "$$", "$$$". */
export const COST_MARKS: Record<CostLevel, string> = {
  free: "Free",
  cheap: "$",
  moderate: "$$",
  splurge: "$$$",
};

/** Soft-deleted ideas can be restored for this many days. */
export const TRASH_DAYS = 30;
