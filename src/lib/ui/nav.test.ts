import { describe, expect, it } from "vitest";
import { HELP_LINKS, isCurrentPath, NAV_ITEMS, REVIEWS_PRIVACY_HREF } from "./nav";

describe("isCurrentPath", () => {
  it("matches the home page only on /", () => {
    expect(isCurrentPath("/", "/")).toBe(true);
    expect(isCurrentPath("/providers", "/")).toBe(false);
  });

  it("matches a section and the pages under it", () => {
    expect(isCurrentPath("/providers", "/providers")).toBe(true);
    expect(isCurrentPath("/providers/dito", "/providers")).toBe(true);
  });

  it("does not match other sections or lookalike paths", () => {
    expect(isCurrentPath("/compare", "/providers")).toBe(false);
    expect(isCurrentPath("/providersx", "/providers")).toBe(false);
  });
});

describe("NAV_ITEMS", () => {
  it("lists Promos, Providers and Plan in order; Compare opens from the listing instead", () => {
    expect(NAV_ITEMS).toEqual([
      { href: "/", label: "Promos" },
      { href: "/providers", label: "Providers" },
      { href: "/plan", label: "Plan" },
    ]);
  });
});

describe("HELP_LINKS", () => {
  it("ends with the Privacy and terms page, set apart from the help sections", () => {
    expect(HELP_LINKS.at(-1)).toEqual({ href: "/privacy", label: "Privacy and terms", separated: true });
    expect(HELP_LINKS.filter((link) => link.separated)).toHaveLength(1);
  });

  it("sends the review form's link to the reviews section of that page", () => {
    expect(REVIEWS_PRIVACY_HREF).toBe("/privacy#reviews");
  });
});
