import type { Metadata } from "next";
import { HashScroll } from "../_components/hash-scroll";

export const metadata: Metadata = { title: "Privacy and terms" };

/**
 * Privacy and terms: what TeleRanker stores, what it doesn't, and what the
 * site promises. One narrow reading column with a numbered contents list
 * that jumps to each section (docs/design.md, "Privacy and terms").
 *
 * Every claim here must match the code: reviews (src/lib/db/reviews.ts),
 * reports (src/lib/db/reports.ts), compare picks (compare-store.ts) and the
 * admin cookie (docs/adr/0003-admin-sign-in.md). Change this page in the same
 * change as any of those. The review form's "How we use reviews" links to
 * REVIEWS_PRIVACY_HREF (src/lib/ui/nav.ts), the #reviews section.
 */

const UPDATED = "Nov 29, 2026";

interface Section {
  id: string;
  title: string;
  lead: React.ReactNode;
  items?: Array<[string, React.ReactNode]>;
}

const SECTIONS: Section[] = [
  {
    id: "not-collected",
    title: "What we don’t collect",
    lead: "TeleRanker works without knowing who you are.",
    items: [
      ["Accounts", "Visitors never sign up or sign in."],
      ["Tracking", "No analytics, ads or tracking scripts."],
      ["Cookies", "None for visitors. The only cookie is the team’s admin sign-in (see Admin sign-in)."],
      ["Your address", "We don’t save your IP address or device details with a review or a report."],
    ],
  },
  {
    id: "in-your-browser",
    title: "What stays in your browser",
    lead: "Some choices are kept on your device and never sent to us.",
    items: [
      ["Compare picks", "Kept in your browser for the open tab only, and gone when you close it."],
      ["Filters and Plan", "Part of the page address, so they are saved only if you bookmark or share it."],
    ],
  },
  {
    id: "reviews",
    title: "How we use reviews",
    lead: "A review is about a provider’s service. It shows only after someone on the team has checked it.",
    items: [
      ["What’s saved", "The provider, the topic, your review (up to 400 characters) and the date it was sent."],
      ["Area", "Optional. A province or city from the official list, shown with your review. Never a street or barangay."],
      ["Name", "Optional, shown with your review. Leave it blank to post as Anonymous."],
      [
        "Checking",
        "Every review waits until someone on the team accepts it. Reviews with a phone number or a link are pointed out to them. Rejected reviews are never shown and are kept for the team only.",
      ],
      ["Please leave out", "Phone numbers, addresses, and anyone else’s personal details."],
      ["Removal", "Ask the TeleRanker team to take a review down and it will be rejected, which removes it from the site."],
      ["How long", "How long reviews are kept hasn’t been decided yet. This page will say once it has."],
    ],
  },
  {
    id: "reports",
    title: "Reporting a wrong detail",
    lead: "A report carries values only: no name, no message, no contact details.",
    items: [
      ["What’s saved", "The promo, what was wrong, the value you saw, where you saw it, and the date."],
      ["Our copy", "The promo’s details as we listed them at that moment, so the team can compare."],
      ["What happens", "A report never changes a promo by itself. The team checks the provider’s official page first."],
    ],
  },
  {
    id: "admin",
    title: "Admin sign-in",
    lead: "Only the TeleRanker team signs in, to check reviews and reports.",
    items: [
      ["The cookie", "One cookie, sent only to the admin pages. It holds the name typed at sign-in and when it ends."],
      ["How long", "12 hours, or until Sign out."],
      ["Decisions", "Each accept, reject, fix or dismiss records the team member’s name and the time."],
    ],
  },
  {
    id: "terms",
    title: "Using TeleRanker",
    lead: "A guide to compare promos, not a place to buy them.",
    items: [
      [
        "Promo details",
        "Taken from each provider’s official pages, with the date they were last checked. They can change at any time: check with the provider before you buy.",
      ],
      ["Ranking", "Value covers price and data only, not coverage or speed. It never names a “best” promo."],
      ["Reviews", "Visitors’ own views of a provider, not TeleRanker’s."],
      ["Providers", "TeleRanker isn’t run by or linked to any provider."],
    ],
  },
  {
    id: "changes",
    title: "Changes",
    lead: "If what we store changes, this page changes first. Any new feature that keeps something you enter is described here before it goes live, with the date above updated.",
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-[39rem] px-4 pt-10 pb-20 sm:px-6 md:pt-24 short:pt-10">
      <header>
        <h1 className="text-[28px] leading-[1.02] font-[560] tracking-[-0.035em] text-fg md:text-[56px] short:text-[28px]">
          Privacy and terms
        </h1>
        <p className="mt-4 text-xs tracking-[0.08em] text-fg-4 uppercase tabular-nums md:mt-6">Last updated {UPDATED}</p>
        <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-pretty text-fg-2 md:text-[17px]">
          <p>
            What TeleRanker stores, what it doesn&rsquo;t, and what you can expect from the site.{" "}
            <span className="text-fg">You never need an account, and nothing you browse is tracked.</span>
          </p>
          <p>Reviews and reports keep only what you put in them, and someone on the team checks each one before anything changes.</p>
        </div>
      </header>

      {/* Contents: each item jumps to its section. */}
      <nav aria-label="On this page" className="mt-10 border-y border-dashed border-line py-6 md:mt-12 md:py-8">
        <ol className="list-decimal space-y-0.5 pl-7 text-[15px] marker:text-fg-4 marker:tabular-nums">
          {SECTIONS.map((section) => (
            <li key={section.id} className="pl-1.5">
              <a
                href={`#${section.id}`}
                className="inline-flex min-h-10 items-center rounded text-fg-3 underline-offset-4 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-12 space-y-14 md:mt-16 md:space-y-16">
        {SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={section.id}>
            <h2
              id={section.id}
              className="scroll-mt-20 text-2xl leading-tight font-[590] tracking-[-0.02em] text-fg sm:scroll-mt-24 md:text-[32px]"
            >
              {section.title}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-pretty text-fg md:text-[17px]">{section.lead}</p>
            {section.items ? (
              <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-pretty text-fg-2 md:text-[17px]">
                {section.items.map(([label, text]) => (
                  <li key={label} className="relative pl-5 before:absolute before:top-[0.7em] before:left-0 before:size-1.5 before:rounded-full before:bg-line-strong">
                    <span className="font-[590] text-fg">{label}.</span> {text}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
      <HashScroll />
    </main>
  );
}
