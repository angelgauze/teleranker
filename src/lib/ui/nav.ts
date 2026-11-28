/**
 * The site header's page links, in order. Compare is not one: it opens from
 * the listing once two promos are picked (direct /compare links still work).
 */
export const NAV_ITEMS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/", label: "Promos" },
  { href: "/providers", label: "Providers" },
  { href: "/plan", label: "Plan" },
];

/**
 * The Help menu, reachable from every page: the help sections (each lands on
 * its section), then, after a rule, the Privacy and terms page.
 */
export const HELP_LINKS: ReadonlyArray<{ href: string; label: string; separated?: boolean }> = [
  { href: "/#how-value", label: "How value is calculated" },
  { href: "/#about-4g-5g", label: "About 4G and 5G" },
  { href: "/providers#update-labels", label: "What the update labels mean" },
  { href: "/privacy", label: "Privacy and terms", separated: true },
];

/** Where the review form's "How we use reviews" link goes (docs/design.md, Reviews). */
export const REVIEWS_PRIVACY_HREF = "/privacy#reviews";

/** True when `pathname` is the link's page or a page under it ("/" matches only itself). */
export function isCurrentPath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
