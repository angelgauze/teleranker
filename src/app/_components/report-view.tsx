import { notFound } from "next/navigation";
import Link from "next/link";
import { loadPromosByIds, type PublishedPromo } from "@/lib/db/promos";
import { formatChecked, formatDataAllocation, formatPeso, formatValidity } from "@/lib/ui/format";
import { SourceLink } from "./source-link";
import { ProviderBadge } from "./provider-badge";
import { RetryButton } from "./retry-button";
import { ReportDialog } from "./report-dialog";
import { ReportForm } from "./report-form";

function ReportTitle({ entry }: { entry: PublishedPromo }) {
  return (
    <>
      <ProviderBadge name={entry.providerName} />
      <span className="truncate">{entry.promo.name}</span>
    </>
  );
}

function ReportShortSummary({ entry }: { entry: PublishedPromo }) {
  const { promo, metrics } = entry;
  const value = metrics.scoreable && metrics.gbPerHundredPesos !== null
    ? `${metrics.gbPerHundredPesos.toFixed(2)} GB per ₱100`
    : "Not comparable";
  return (
    <>
      {formatPeso(promo.priceCentavos)} · {formatDataAllocation(promo.dataKind, metrics.totalGb)} ·{" "}
      {formatValidity(promo.validityValue, promo.validityUnit, promo.noExpiry)} · {value} ·{" "}
      {formatChecked(promo.lastVerifiedAt, entry.origin)} ·{" "}
      <SourceLink
        compact
        sourceUrl={promo.sourceUrl}
        providerName={entry.providerName}
        providerPromoPageUrl={entry.providerPromoPageUrl}
      />
    </>
  );
}

function PromoFacts({ entry, inDialog }: { entry: PublishedPromo; inDialog: boolean }) {
  const { promo, metrics } = entry;
  const value = metrics.scoreable && metrics.gbPerHundredPesos !== null
    ? metrics.gbPerHundredPesos.toFixed(2)
    : "Not comparable";

  return (
    <section className={`border-b border-line-soft px-4 py-4 sm:px-7 ${inDialog ? "short:hidden" : ""}`}>
      <dl className="grid grid-cols-4 gap-2 sm:gap-4">
        <div>
          <dt className="text-xs text-fg-4">Price</dt>
          <dd className="mt-1 text-[17px] font-[590] tabular-nums text-fg">{formatPeso(promo.priceCentavos)}</dd>
        </div>
        <div>
          <dt className="text-xs text-fg-4">Data</dt>
          <dd className="mt-1 text-[15px] font-medium tabular-nums text-fg">
            {formatDataAllocation(promo.dataKind, metrics.totalGb)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-fg-4">Validity</dt>
          <dd className="mt-1 text-[15px] font-medium tabular-nums text-fg">
            {formatValidity(promo.validityValue, promo.validityUnit, promo.noExpiry)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-fg-4">GB per ₱100</dt>
          <dd className="mt-1 text-[15px] font-[590] tabular-nums text-fg">{value}</dd>
        </div>
      </dl>
      <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-fg-3">
        <span>{formatChecked(promo.lastVerifiedAt, entry.origin)}</span>
        <span aria-hidden="true">·</span>
        <SourceLink
          compact
          sourceUrl={promo.sourceUrl}
          providerName={entry.providerName}
          providerPromoPageUrl={entry.providerPromoPageUrl}
        />
      </p>
      {metrics.comparableGb !== null && metrics.totalGb !== null && metrics.comparableGb !== metrics.totalGb ? (
        <p className="mt-1 text-xs text-fg-4">
          {metrics.comparableGb} GB works on any app
        </p>
      ) : null}
    </section>
  );
}

function ReportBody({ entry, inDialog }: { entry: PublishedPromo; inDialog: boolean }) {
  return (
    <div className={inDialog ? "flex min-h-full flex-col" : ""}>
      <PromoFacts entry={entry} inDialog={inDialog} />
      <ReportForm entry={entry} inDialog={inDialog} />
    </div>
  );
}

function ReportUnavailable({ inDialog }: { inDialog: boolean }) {
  const body = (
    <div role="alert" className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-[590] text-fg">Report unavailable</h2>
      <p className="mt-2 text-sm leading-relaxed text-fg-3">
        We couldn&rsquo;t load this promo right now. Try again in a moment.
      </p>
      <div className="mt-4">
        <RetryButton />
      </div>
    </div>
  );
  return inDialog ? (
    <ReportDialog title="Report unavailable">{body}</ReportDialog>
  ) : (
    <main data-bare className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[34rem]">{body}</div>
    </main>
  );
}

function ReportNotFound() {
  return (
    <ReportDialog title="Promo not found">
      <div role="status" className="p-5 sm:p-7">
        <p className="text-sm leading-relaxed text-fg-3">This promo isn&rsquo;t listed any more.</p>
        {/* A full navigation closes the report pop-up. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-fg underline underline-offset-4">
          Back to promos
        </a>
      </div>
    </ReportDialog>
  );
}

export async function ReportPageContent({ id, inDialog }: { id: string; inDialog: boolean }) {
  const result = await loadPromosByIds([id]);
  if (result.databaseUnavailable) return <ReportUnavailable inDialog={inDialog} />;
  const entry = result.promos[0];
  if (!entry) {
    if (inDialog) return <ReportNotFound />;
    notFound();
  }

  if (inDialog) {
    return (
      <ReportDialog title={<ReportTitle entry={entry} />} shortSummary={<ReportShortSummary entry={entry} />}>
        <ReportBody entry={entry} inDialog />
      </ReportDialog>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 pt-7 pb-16 sm:px-6 md:pt-16 short:pt-7">
      <header className="grid gap-x-12 gap-y-2.5 md:grid-cols-2 md:items-start md:gap-y-4">
        <h1 className="text-[28px] leading-[1.1] font-[560] tracking-[-0.03em] text-fg md:text-[56px] short:text-[28px]">
          Report a problem
        </h1>
        <p className="max-w-[46ch] text-[15px] leading-relaxed text-fg-2 md:pt-2 md:text-xl short:pt-0 short:text-[15px]">
          Tell us what you saw. We&rsquo;ll check the provider&rsquo;s source before changing any listing details.
        </p>
      </header>
      <section className="mx-auto mt-8 max-w-[640px] md:mt-12 short:mt-6">
        <div className="mb-4 flex items-center gap-2">
          <ProviderBadge name={entry.providerName} />
          <h2 className="truncate text-[17px] font-[590] text-fg">{entry.promo.name}</h2>
        </div>
        <ReportBody entry={entry} inDialog={false} />
        <p className="mt-5">
          <LinkBackToPromos />
        </p>
      </section>
    </main>
  );
}

function LinkBackToPromos() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center text-[13px] text-fg-3 underline underline-offset-4 hover:text-fg">
      Back to promos
    </Link>
  );
}
