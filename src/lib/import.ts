/**
 * Turns pasted text (e.g. a Notes list) into ideas.
 * - One idea per line; bullets, checkboxes and numbering are stripped.
 * - A line ending in ":" or starting with "#" is a category heading; the
 *   ideas below it get that category.
 * Pure so it can be unit tested and run on the client for the preview.
 */

export type ParsedIdea = { title: string; category: string | null };

const BULLET = /^\s*(?:[-*•◦▪‣·–—]|\[[ xX✓]?\]|[☐☑✅✔︎✓]|\d{1,3}[.)])\s*/u;

export function cleanLine(line: string): string {
  let s = line.replace(/ /g, " ").trim();
  // Strip stacked markers like "- [ ] " or "1. ☐ ".
  for (let i = 0; i < 3; i++) {
    const next = s.replace(BULLET, "");
    if (next === s) break;
    s = next.trim();
  }
  return s.replace(/\s+/g, " ").slice(0, 120);
}

export function parseImport(text: string): ParsedIdea[] {
  const out: ParsedIdea[] = [];
  let category: string | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const heading = trimmed.match(/^#+\s*(.+?)\s*:?\s*$/) ?? trimmed.match(/^([^:]{1,40}):\s*$/);
    if (heading && !BULLET.test(trimmed)) {
      category = heading[1].trim().slice(0, 40) || null;
      continue;
    }
    const title = cleanLine(trimmed);
    if (title) out.push({ title, category });
  }
  return out;
}

export function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
