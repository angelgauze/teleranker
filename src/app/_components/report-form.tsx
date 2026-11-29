"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { PublishedPromo } from "@/lib/db/promos";
import { sendReport, type FormState } from "@/app/_actions/feedback";
import {
  REPORT_REASON_LABELS,
  REPORT_REASONS,
  REPORT_SEEN_WHERE,
  REPORT_SEEN_WHERE_LABELS,
  REPORTABLE_COMPATIBILITY,
  type ReportReason,
  type ReportSeenWhere,
} from "@/lib/schema/report";
import { COMPATIBILITY_LABELS, formatDataAllocation, formatPeso, formatValidity } from "@/lib/ui/format";

const INITIAL_STATE: FormState = { status: "idle" };
const FIELD =
  "mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-fg placeholder:text-fg-4 hover:border-line-strong focus-visible:border-fg-4 focus-visible:outline-none";
const CHOICE =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-2 text-center text-[13px] leading-snug text-fg-2 hover:border-line-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2";

function fieldError(state: FormState, field: string): string | undefined {
  return state.status === "invalid" ? state.fieldErrors[field] : undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-1.5 text-[13px] leading-snug text-fg-2">
      {message}
    </p>
  ) : null;
}

function ReasonTiles({
  value,
  onChange,
  error,
}: {
  value: ReportReason | "";
  onChange: (value: ReportReason) => void;
  error?: string;
}) {
  return (
    <fieldset aria-describedby={error ? "reason-error" : undefined}>
      <legend className="text-sm font-medium text-fg-2">What&rsquo;s wrong?</legend>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {REPORT_REASONS.map((reason) => (
          <label
            key={reason}
            className={`${CHOICE} ${value === reason ? "border-line-strong bg-selected font-[590] text-fg" : ""}`}
          >
            <input
              className="sr-only"
              type="radio"
              name="reason"
              value={reason}
              checked={value === reason}
              onChange={() => onChange(reason)}
            />
            {REPORT_REASON_LABELS[reason]}
          </label>
        ))}
      </div>
      <FieldError id="reason-error" message={error} />
    </fieldset>
  );
}

function WhereTiles({
  value,
  onChange,
  error,
}: {
  value: ReportSeenWhere;
  onChange: (value: ReportSeenWhere) => void;
  error?: string;
}) {
  return (
    <fieldset aria-describedby={error ? "seen-where-error" : undefined}>
      <legend className="text-sm font-medium text-fg-2">Where did you see it?</legend>
      <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg border border-line bg-canvas p-1">
        {REPORT_SEEN_WHERE.map((where) => (
          <label
            key={where}
            className={`flex min-h-11 cursor-pointer items-center justify-center rounded-md px-2 text-center text-[13px] leading-snug has-[:focus-visible]:outline-2 ${
              value === where ? "bg-selected font-[590] text-fg" : "text-fg-3 hover:text-fg"
            }`}
          >
            <input
              className="sr-only"
              type="radio"
              name="seenWhere"
              value={where}
              checked={value === where}
              onChange={() => onChange(where)}
            />
            {REPORT_SEEN_WHERE_LABELS[where]}
          </label>
        ))}
      </div>
      <FieldError id="seen-where-error" message={error} />
    </fieldset>
  );
}

export function ReportForm({ entry, inDialog }: { entry: PublishedPromo; inDialog: boolean }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(sendReport, INITIAL_STATE);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [seenWhere, setSeenWhere] = useState<ReportSeenWhere>("PROVIDER_SITE");
  const [seenCompatibility, setSeenCompatibility] = useState<(typeof REPORTABLE_COMPATIBILITY)[number] | "">("");
  const reasonError =
    state.status === "invalid" && reason === ""
      ? "Pick what’s wrong first, so we know what to re-check."
      : undefined;

  if (state.status === "sent") {
    return (
      <section role="status" aria-live="polite" className="m-4 rounded-xl border border-line bg-surface p-5 sm:m-7">
        <h3 className="font-[590] text-fg">Thanks. We&rsquo;ll check the provider&rsquo;s source.</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-fg-3">
          Reports go to the TeleRanker team. They don&rsquo;t change promo details by themselves.
        </p>
        {inDialog ? (
          // A full navigation closes the report pop-up.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-fg underline underline-offset-4">
            Back to promos
          </a>
        ) : (
          <Link href="/" className="mt-4 inline-flex min-h-11 items-center text-sm text-fg underline underline-offset-4">
            Back to promos
          </Link>
        )}
      </section>
    );
  }

  const dataError = fieldError(state, "seenDataGb");
  const validityError = fieldError(state, "seenValidityDays");

  return (
    <form
      action={formAction}
      noValidate
      className={`px-4 pt-4 sm:px-7 ${inDialog ? "flex flex-1 flex-col" : ""}`}
    >
      <input type="hidden" name="promoId" value={entry.id} />
      <input type="hidden" name="website" value="" />

      <div className="space-y-5">
        <ReasonTiles value={reason} onChange={setReason} error={reasonError} />

        {reason === "PRICE" ? (
          <div className="grid gap-4 sm:grid-cols-[1fr_1.2fr]">
            <div>
              <label htmlFor="seen-price" className="text-sm font-medium text-fg-2">
                Price you saw ₱
              </label>
              <input
                id="seen-price"
                name="seenPricePesos"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="100000"
                step="0.01"
                placeholder="75"
                aria-invalid={Boolean(fieldError(state, "seenPricePesos"))}
                aria-describedby={fieldError(state, "seenPricePesos") ? "seen-price-error" : undefined}
                className={FIELD}
              />
              <FieldError id="seen-price-error" message={fieldError(state, "seenPricePesos")} />
              <p className="mt-1.5 text-[13px] text-fg-4">We list {formatPeso(entry.promo.priceCentavos)}.</p>
            </div>
            <WhereTiles value={seenWhere} onChange={setSeenWhere} error={fieldError(state, "seenWhere")} />
          </div>
        ) : null}

        {reason === "DATA_VALIDITY" ? (
          <div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="seen-data" className="text-sm font-medium text-fg-2">
                  Data you saw, GB
                </label>
                <input
                  id="seen-data"
                  name="seenDataGb"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="10000"
                  step="0.01"
                  defaultValue={entry.metrics.totalGb ?? ""}
                  aria-invalid={Boolean(dataError)}
                  aria-describedby={dataError ? "seen-data-error" : undefined}
                  className={FIELD}
                />
                <FieldError id="seen-data-error" message={dataError} />
              </div>
              <div>
                <label htmlFor="seen-validity" className="text-sm font-medium text-fg-2">
                  Days it lasts
                </label>
                <input
                  id="seen-validity"
                  name="seenValidityDays"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="3650"
                  step="1"
                  defaultValue={entry.metrics.validityDays ?? ""}
                  aria-invalid={Boolean(validityError)}
                  aria-describedby={validityError ? "seen-validity-error" : undefined}
                  className={FIELD}
                />
                <FieldError id="seen-validity-error" message={validityError} />
              </div>
            </div>
            <p className="mt-2 text-[13px] leading-snug text-fg-4">
              We list {formatDataAllocation(entry.promo.dataKind, entry.metrics.totalGb)} for{" "}
              {formatValidity(entry.promo.validityValue, entry.promo.validityUnit, entry.promo.noExpiry)}. Change only what&rsquo;s different.
            </p>
            {fieldError(state, "form") ? <FieldError id="data-validity-error" message={fieldError(state, "form")} /> : null}
          </div>
        ) : null}

        {reason === "COMPATIBILITY" ? (
          <fieldset aria-describedby={fieldError(state, "seenCompatibility") ? "compatibility-error" : undefined}>
            <legend className="text-sm font-medium text-fg-2">Which support did you see?</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {REPORTABLE_COMPATIBILITY.map((compatibility) => (
                <label
                  key={compatibility}
                  className={`${CHOICE} ${seenCompatibility === compatibility ? "border-line-strong bg-selected font-[590] text-fg" : ""}`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="seenCompatibility"
                    value={compatibility}
                    checked={seenCompatibility === compatibility}
                    onChange={() => setSeenCompatibility(compatibility)}
                  />
                  {COMPATIBILITY_LABELS[compatibility]}
                </label>
              ))}
            </div>
            <FieldError id="compatibility-error" message={fieldError(state, "seenCompatibility")} />
            <p className="mt-1.5 text-[13px] text-fg-4">We list {COMPATIBILITY_LABELS[entry.promo.compatibility]}.</p>
          </fieldset>
        ) : null}

        {reason === "UNAVAILABLE" ? (
          <p className="text-[13px] leading-relaxed text-fg-3">
            No extra details needed. We&rsquo;ll check whether the provider still offers this promo.
          </p>
        ) : null}

        {reason !== "PRICE" ? (
          <WhereTiles value={seenWhere} onChange={setSeenWhere} error={fieldError(state, "seenWhere")} />
        ) : null}
      </div>

      {state.status === "error" ? (
        <p role="alert" className="mt-4 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-fg-2">
          {state.message}
        </p>
      ) : null}

      <footer className="mt-auto flex flex-col-reverse gap-3 border-t border-line-soft bg-panel py-4 pt-5 max-md:sticky max-md:bottom-0 max-md:-mx-4 max-md:px-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:py-5">
        <p className="text-[13px] leading-relaxed text-fg-3">
          We re-check the provider&rsquo;s source before anything on the listing changes. Reports go to the TeleRanker team, not to the provider.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-fg px-5 text-sm font-[590] text-canvas hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 max-md:w-full"
        >
          {pending ? "Sending…" : "Send report"}
        </button>
      </footer>
    </form>
  );
}
