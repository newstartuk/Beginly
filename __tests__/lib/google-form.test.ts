import { describe, it, expect } from "vitest";
import { toGoogleFormEmbedUrl } from "@/lib/google-form";

describe("toGoogleFormEmbedUrl", () => {
  it.each([
    ["a share link", "https://docs.google.com/forms/d/e/1FAI-p_Q/viewform?usp=sharing"],
    ["a link that's already embedded", "https://docs.google.com/forms/d/e/1FAI-p_Q/viewform?embedded=true"],
    ["a link with spaces around it", "  https://docs.google.com/forms/d/e/1FAI-p_Q/viewform  "],
    ["a link copied from a second Google account", "https://docs.google.com/forms/u/1/d/e/1FAI-p_Q/viewform"],
  ])("converts %s", (_, raw) => {
    expect(toGoogleFormEmbedUrl(raw)).toBe("https://docs.google.com/forms/d/e/1FAI-p_Q/viewform?embedded=true");
  });

  it("turns an editor link into the public form", () => {
    expect(toGoogleFormEmbedUrl("https://docs.google.com/forms/d/abc123/edit#responses"))
      .toBe("https://docs.google.com/forms/d/abc123/viewform?embedded=true");
  });

  it("keeps prefilled answers", () => {
    expect(toGoogleFormEmbedUrl("https://docs.google.com/forms/d/e/1FAI/viewform?usp=pp_url&entry.1=IAA"))
      .toBe("https://docs.google.com/forms/d/e/1FAI/viewform?entry.1=IAA&embedded=true");
  });

  it.each([
    ["nothing", undefined],
    ["an empty value", ""],
    ["text that isn't a link", "not a link"],
    ["a short link", "https://forms.gle/AbC123xy"],
    ["another Google page", "https://docs.google.com/document/d/abc123/edit"],
    ["another site", "https://docs.google.com.example.com/forms/d/e/1FAI/viewform"],
    ["a script link", "javascript:alert(1)"],
    ["an insecure link", "http://docs.google.com/forms/d/e/1FAI/viewform"],
  ])("rejects %s", (_, raw) => {
    expect(toGoogleFormEmbedUrl(raw)).toBeNull();
  });
});
