import { describe, expect, it } from "vitest";
import { ideaInput, normalizePhone, profileInput } from "@/lib/validation";
import { isAllowedEmail } from "@/lib/allowlist";

const CAT = "11111111-1111-4111-8111-111111111111";

describe("ideaInput", () => {
  it("requires a title and a category", () => {
    const r = ideaInput.safeParse({ title: " ", categoryIds: [] });
    expect(r.success).toBe(false);
  });

  it("turns empty optional fields into null and parses cost", () => {
    const r = ideaInput.parse({ title: "Picnic", categoryIds: [CAT], description: "", estCost: "12.5", linkUrl: "" });
    expect(r).toMatchObject({ description: null, estCost: 12.5, linkUrl: null, costLevel: null });
  });

  it("rejects links without http(s)", () => {
    expect(ideaInput.safeParse({ title: "x", categoryIds: [CAT], linkUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("phones", () => {
  it("normalizes to E.164", () => {
    expect(normalizePhone("(416) 555-0123")).toBe("+14165550123");
    expect(normalizePhone("+44 7700 900123")).toBe("+447700900123");
    expect(normalizePhone("123")).toBeNull();
  });

  it("profile accepts an empty phone", () => {
    expect(profileInput.parse({ displayName: "Cody", color: "sky", phone: "" }).phone).toBeNull();
  });
});

describe("allowlist", () => {
  it("is case and space insensitive", () => {
    process.env.ALLOWED_EMAILS = " Cody@Example.com , sam@example.com";
    expect(isAllowedEmail("cody@example.com")).toBe(true);
    expect(isAllowedEmail("SAM@example.com ")).toBe(true);
    expect(isAllowedEmail("eve@example.com")).toBe(false);
    expect(isAllowedEmail(null)).toBe(false);
  });
});
