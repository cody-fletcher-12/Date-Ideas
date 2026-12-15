/**
 * Named colours used for categories and people. Stored by key in the
 * database; the actual colours live in globals.css (--swatch-<key>) so light
 * and dark mode each get readable versions.
 */
export const SWATCHES = [
  { key: "rose", label: "Rose" },
  { key: "tomato", label: "Tomato" },
  { key: "tangerine", label: "Tangerine" },
  { key: "honey", label: "Honey" },
  { key: "sage", label: "Sage" },
  { key: "teal", label: "Teal" },
  { key: "sky", label: "Sky" },
  { key: "lilac", label: "Lilac" },
  { key: "plum", label: "Plum" },
  { key: "cocoa", label: "Cocoa" },
] as const;

export type SwatchKey = (typeof SWATCHES)[number]["key"];

export const SWATCH_KEYS = SWATCHES.map((s) => s.key) as [SwatchKey, ...SwatchKey[]];

export function swatchOrDefault(key: string | null | undefined, fallback: SwatchKey = "cocoa"): SwatchKey {
  return (SWATCH_KEYS as string[]).includes(key ?? "") ? (key as SwatchKey) : fallback;
}

export const DEFAULT_CATEGORIES: { name: string; emoji: string; color: SwatchKey }[] = [
  { name: "Activity", emoji: "🎳", color: "tangerine" },
  { name: "Food spot", emoji: "🍜", color: "tomato" },
  { name: "Photography", emoji: "📸", color: "sky" },
  { name: "Chill night", emoji: "🕯️", color: "lilac" },
  { name: "Getaway", emoji: "🧳", color: "teal" },
];
