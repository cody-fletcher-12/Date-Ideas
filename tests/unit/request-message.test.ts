import { describe, expect, it } from "vitest";
import { detectPlatform, renderRequestMessage, smsHref } from "@/lib/request-message";

describe("renderRequestMessage", () => {
  const vars = { partner: "Sam", title: "Ramen night", date: null, link: "https://x.app/ideas/1" };

  it("fills the default template", () => {
    expect(renderRequestMessage(null, vars)).toBe(`Hey Sam! I'd love to do "Ramen night" with you. Are you in? 💕 https://x.app/ideas/1`);
  });

  it("adds a friendly date", () => {
    expect(renderRequestMessage("{title}{date}", { ...vars, date: "2026-12-19" })).toBe("Ramen night on Saturday, Dec 19");
  });
});

describe("sms links", () => {
  it("uses & on iPhone and ? elsewhere", () => {
    expect(smsHref("+14165550123", "hi there", "ios")).toBe("sms:+14165550123&body=hi%20there");
    expect(smsHref("+14165550123", "hi there", "android")).toBe("sms:+14165550123?body=hi%20there");
  });

  it("detects the platform", () => {
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 15; Pixel 8)")).toBe("android");
  });
});
