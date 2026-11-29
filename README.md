# TeleRanker

Comparison site for mobile telecom promos in the Philippines (Globe, Smart,
DITO, TNT and GOMO; the provider list is configurable). Requirements live in
[`AGENTS.md`](./AGENTS.md).

## Status

| Area | State |
| --- | --- |
| Promo listing with filters and sorting | Implemented |
| Value ranking (GB per ₱100) | Implemented ([`docs/ranking.md`](./docs/ranking.md)) |
| Compare view (up to two promos) | Implemented |
| DITO collector | Working; run manually until the weekly job has a host |
| Globe collector | Implemented, but the site currently blocks it; hand-entered promos are listed beside collected ones |
| Smart, TNT, GOMO | Manual import only ([`docs/providers.md`](./docs/providers.md)) |
| Safe publishing, run logs, alerts | Implemented (alerts go to the console until a channel is chosen) |
| Provider pages and site navigation | Implemented, including provider review summaries |
| Reviews and promo reports | Report UI, provider review summaries, public review list and review submission form implemented; reviews are moderated before display (`src/app/_actions/feedback.ts`) |
| Admin panel (review and report queues) | Implemented behind a shared passcode ([`docs/adr/0003-admin-sign-in.md`](./docs/adr/0003-admin-sign-in.md)) |

No provider data is committed to this repository. Promos appear only after a
collection run or a manual import publishes to your own database.

## Stack

TypeScript (strict), Next.js App Router (React 19), Tailwind CSS v4,
PostgreSQL, Prisma 7 (`prisma-client` generator + `@prisma/adapter-pg`), Zod 4,
Cheerio, Vitest and tsx. Rationale:
[`docs/adr/0001-tech-stack.md`](./docs/adr/0001-tech-stack.md).

## Setup

```bash
pnpm install
cp .env.example .env                               # set DATABASE_URL
pnpm db:migrate                                    # create the schema
pnpm scrape --provider=all --live --publish        # collect and publish promos
pnpm import:promos --file=<promos.csv> --publish   # hand-entered providers (CSV kept outside the repo)
pnpm dev                                           # http://localhost:3000
```

`DATABASE_URL` must be a PostgreSQL connection string. `.env` is gitignored;
`.env.example` is committed.

## Deploying

1. Set `DATABASE_URL`, `ADMIN_PASSCODE_HASH` and `ADMIN_SESSION_SECRET` in the host's
   environment settings, never in a committed file ([Admin](#admin)).
2. Build with `pnpm install` (also generates the Prisma client) and `pnpm build`.
3. Apply migrations with `pnpm db:deploy`. Never run `db:migrate` against a hosted database.
4. Load data from any machine whose `DATABASE_URL` points at the hosted database: run the
   scrape with `--publish`, then the import with the sheet. The site shows the data at once.
5. Back up the database (`pg_dump`) before demos and releases.

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` / `build` / `start` | Next.js dev server, production build, production server |
| `pnpm lint` / `pnpm typecheck` | ESLint / `tsc --noEmit` |
| `pnpm test` / `pnpm test:watch` | Unit tests (no database needed) |
| `pnpm db:setup-test` / `pnpm test:db` | Prepare the `*_test` database, then run the PostgreSQL tests ([Tests](#tests)) |
| `pnpm db:generate` / `db:migrate` / `db:studio` | Prisma client, migrations, data browser |
| `pnpm db:deploy` | Apply migrations to a hosted database ([Deploying](#deploying)) |
| `pnpm scrape --provider=<id> --live [--publish]` | Collect promos (`dito`, `globe` or `all`) |
| `pnpm scrape --provider=<id> --fixture=<path>` | Parse a saved page offline |
| `pnpm scrape ... --accept-smaller-set` | Publish a held-back run after checking the provider's page ([maintenance](./docs/providers.md#maintenance-runs-on-hold-and-errors)) |
| `pnpm import:promos --file=<csv> [--publish]` | Validate (and publish) the hand-entered promo sheet, listed beside collected promos ([manual import](./docs/providers.md#manual-import)) |
| `pnpm overrides:template --provider=<id> --out=<csv>` | Export the override sheet for a collected provider, pre-filled ([checked values](./docs/providers.md#checked-values-on-collected-promos-overrides)) |
| `pnpm import:overrides --file=<csv> [--publish]` | Validate (and save) checked 4G/5G values for collected promos |
| `pnpm admin:passcode` | Print the admin passcode hash and session secret for `.env` ([Admin](#admin)) |

## Layout

```
prisma/                     Schema (Provider, Promo, PromoOverride, Review, PromoReport, ScrapeRun) and migrations
src/app/                    Listing, compare, plan and provider pages
src/app/admin/              Admin sign-in and the review and report queues
src/app/_actions/           Form actions for reviews and promo reports
src/proxy.ts                Early redirect to admin sign-in (every admin page and action checks again)
src/lib/admin/              Passcode hashing, signed session cookie, sign-in limit, report wording
src/lib/reviews/            Review topics, flags (phone numbers, links) and review areas (PSGC)
src/lib/schema/             Zod schemas: the single validation boundary
src/lib/collect/            Fetching, validation, publish policy, alerts, provider registry
src/lib/collect/collectors/ Provider parsers and HTML fixtures
src/lib/db/                 Prisma client, repository, listing queries, error messages
src/lib/manual/             CSV parser, promo sheet and override sheet import
src/lib/overrides/          Applying checked values to collected promos
src/lib/providers/          Provider page summaries
src/lib/ranking/            Value metric and sorting
src/lib/ui/                 Formatting and status helpers
scripts/                    Collection, import and test-database CLIs
docs/                       ADR, ranking formula, provider decisions
```

Nothing outside `collectors/` knows a provider's markup; ranking and UI code
never import from it; every record written to `Promo` passes
`promoInputSchema` first.

## How it works

**Collection.** A collector parses a provider page into drafts, every draft is
validated, and the run publishes only if it passes the safety check (enough
records, few rejections, not much smaller than before). Otherwise the previous
promos stay listed, an alert is raised, and the run is logged. Promos that
disappear become "no longer offered", not deleted. Details:
[`docs/providers.md`](./docs/providers.md).

**Ranking.** Value is all-access GB per ₱100. Validity is shown separately as
GB/day and ₱/day. Unlimited promos and promos with unknown data or validity are
listed but never scored. Coverage and speed are not part of the score. Details:
[`docs/ranking.md`](./docs/ranking.md).

**Data model.**

- Money is integer centavos (`7000` is ₱70.00).
- Data is `TOTAL`, `UNLIMITED`, `NONE` or `UNKNOWN`; unknown is never stored
  as zero. `allAccessGb` is the all-network part when a provider splits data.
- `noExpiry` marks promos that never expire, distinct from unknown validity.
- Compatibility is about phones: `FIVE_G` needs a 5G phone,
  `FOUR_G_AND_FIVE_G` works on any LTE phone, `UNKNOWN` by default.
- `origin` is `COLLECTED` (collector run) or `MANUAL` (import).
- `PromoOverride` holds values a person checked (4G/5G compatibility for now),
  applied on top of collected promos on every run.
- A promo not re-checked for more than 14 days shows as "Outdated"
  (`src/lib/freshness.ts`).

## Admin

The admin panel (`/admin`) holds the review and report queues. Sign-in is one
shared team passcode plus your name ([ADR 0003](./docs/adr/0003-admin-sign-in.md)).
Nothing about admins is stored in the database: the server keeps only a hash
of the passcode, in an environment variable.

1. Pick a passphrase of at least 12 characters (a few random words) and keep it
   in a password manager.
2. Run `pnpm admin:passcode` and type it twice. It prints `ADMIN_PASSCODE_HASH`
   and a fresh `ADMIN_SESSION_SECRET`.
3. Put both lines in `.env` and in the host's environment settings.
4. Share the passphrase privately with the team. To lock someone out, or after
   a leak, run the command again with a new passphrase: every session ends.

Five wrong passcodes from one address wait 15 minutes. Each decision records
the name typed at sign-in and the time.

**Review areas.** A review can name its area: a province, a Metro Manila city
or Pateros, or an independent city, from the PSA's Philippine Standard
Geographic Code. The list is `src/lib/reviews/areas.json` (from the 3rd quarter
2026 Provincial Summary); reviews store the 10-digit code. To refresh it,
download a newer "PSGC Provincial Summary" from psa.gov.ph and convert its
rows to the same JSON shape (code, name, kind, region), keeping every code
already in use.

## Tests

```bash
pnpm test
```

Covers schemas, parsing, provider parsers against saved fixtures, the publish
policy, collection runs, the manual import, filters, formatting and the
ranking formula. Tests never call provider websites and use synthetic data.

The PostgreSQL tests (`src/lib/db/*.db.test.ts`) run against a separate
database, never the real one:

```bash
# once: add TEST_DATABASE_URL to .env (see .env.example); its name must end in "_test"
pnpm db:setup-test     # creates it and applies migrations (re-run after a new migration)
pnpm test:db
```

Without `TEST_DATABASE_URL` they are skipped.

## Dependencies beyond the framework

- `zod`: one validation layer for scraped, imported and user input.
- `cheerio`: HTML parsing for provider pages.
- `@prisma/client`, `@prisma/adapter-pg`, `prisma`, `dotenv`: database layer.
- `vitest`: tests. `tsx`: runs the TypeScript CLIs.

## Open decisions

Tracked in [`AGENTS.md`](./AGENTS.md) §14, notably: provider terms sign-off
before scheduled runs, where the weekly job runs and how alerts are delivered,
coverage and speed sources, admin authentication, review rules, and hosting.
