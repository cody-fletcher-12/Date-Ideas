import { describe, expect, it } from "vitest";
import { cleanLine, normalizeTitle, parseImport } from "@/lib/import";

describe("cleanLine", () => {
  it("strips bullets, checkboxes and numbers", () => {
    expect(cleanLine("- Ramen night")).toBe("Ramen night");
    expect(cleanLine("• Ramen night")).toBe("Ramen night");
    expect(cleanLine("- [ ] Ramen night")).toBe("Ramen night");
    expect(cleanLine("☐ Ramen night")).toBe("Ramen night");
    expect(cleanLine("12. Ramen night")).toBe("Ramen night");
    expect(cleanLine("3) Ramen   night ")).toBe("Ramen night");
  });

  it("keeps numbers that are part of the idea", () => {
    expect(cleanLine("10 pin bowling")).toBe("10 pin bowling");
  });
});

describe("parseImport", () => {
  it("reads one idea per line and skips blanks", () => {
    expect(parseImport("Picnic\n\n- Bowling\n")).toEqual([
      { title: "Picnic", category: null },
      { title: "Bowling", category: null },
    ]);
  });

  it("applies category headings to the lines below them", () => {
    const text = "Food spot:\n- Kinton Ramen\n- Tacos\n\n# Activity\n- Mini golf";
    expect(parseImport(text)).toEqual([
      { title: "Kinton Ramen", category: "Food spot" },
      { title: "Tacos", category: "Food spot" },
      { title: "Mini golf", category: "Activity" },
    ]);
  });

  it("doesn't treat a bulleted line with a colon as a heading", () => {
    expect(parseImport("- Movie: Dune")).toEqual([{ title: "Movie: Dune", category: null }]);
  });
});

it("normalizes titles for duplicate checks", () => {
  expect(normalizeTitle("Ramen  at Kinton!")).toBe(normalizeTitle("ramen at kinton"));
});
