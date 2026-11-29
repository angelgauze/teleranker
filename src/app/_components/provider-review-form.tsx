"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { postReview, type FormState } from "@/app/_actions/feedback";
import { searchAreas, type Area } from "@/lib/reviews/areas";
import { REVIEW_BODY_MAX_LENGTH, REVIEW_NAME_MAX_LENGTH } from "@/lib/schema/review";
import { REVIEW_TOPICS, REVIEW_TOPIC_LABELS, type ReviewTopic } from "@/lib/reviews/topics";
import { REVIEWS_PRIVACY_HREF } from "@/lib/ui/nav";

const INITIAL_STATE: FormState = { status: "idle" };
const FIELD =
  "mt-1.5 min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-4 hover:border-line-strong focus-visible:border-fg-4 focus-visible:outline-none";
const CHOICE =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-1 text-center text-[13px] leading-snug text-fg-2 hover:border-line-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2";

function fieldError(state: FormState, field: string): string | undefined {
  if (state.status !== "invalid") return undefined;
  const message = state.fieldErrors[field];
  if (!message) return undefined;
  if (field === "topic") return "Choose what your review is about.";
  if (field === "body") {
    return message.startsWith("Too big")
      ? `Keep your review to ${REVIEW_BODY_MAX_LENGTH} characters or fewer.`
      : "Write about your experience.";
  }
  if (field === "areaCode") return "Pick an area from the suggestions or leave it blank.";
  if (field === "displayName") return `Use a name up to ${REVIEW_NAME_MAX_LENGTH} characters.`;
  return message;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="mt-1.5 text-[13px] leading-snug text-fg-2">
      {message}
    </p>
  ) : null;
}

function AreaCombobox({ error }: { error?: string }) {
  const [areaCode, setAreaCode] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const results = useMemo(() => searchAreas(query), [query]);
  const expanded = open && results.length > 0;
  const visibleError = areaCode ? undefined : error;

  function choose(area: Area) {
    setAreaCode(area.code);
    setQuery(area.name);
    setOpen(false);
    setActiveIndex(-1);
  }

  return (
    <div>
      <label htmlFor="review-area" className="text-[13px] font-medium text-fg-2">
        Area <span className="text-fg-4">· optional</span>
      </label>
      <input type="hidden" name="areaCode" value={areaCode} />
      <div className="relative">
        <input
          id="review-area"
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? "review-area-options" : undefined}
          aria-activedescendant={expanded && activeIndex >= 0 ? `review-area-option-${activeIndex}` : undefined}
          aria-invalid={Boolean(visibleError)}
          aria-describedby={`review-area-help${visibleError ? " review-area-error" : ""}`}
          value={query}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
            setActiveIndex(-1);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setAreaCode("");
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && results.length > 0) {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((current) => Math.min(current + 1, results.length - 1));
            } else if (event.key === "ArrowUp" && results.length > 0) {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((current) => (current <= 0 ? results.length - 1 : current - 1));
            } else if (event.key === "Enter" && expanded && activeIndex >= 0) {
              event.preventDefault();
              choose(results[activeIndex]);
            } else if (event.key === "Escape") {
              setOpen(false);
              setActiveIndex(-1);
            }
          }}
          className={`${FIELD} pr-10 ${visibleError ? "border-fg-2" : ""}`}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-3"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
        {expanded ? (
          <ul
            id="review-area-options"
            role="listbox"
            className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-line-strong bg-panel p-1 shadow-[0_12px_32px_rgb(0_0_0/0.4)]"
          >
            {results.map((area, index) => (
              <li key={area.code} role="presentation">
                <button
                  id={`review-area-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={area.code === areaCode}
                  tabIndex={-1}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => choose(area)}
                  className={`flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm ${
                    index === activeIndex ? "bg-selected text-fg" : "text-fg-2 hover:bg-selected"
                  }`}
                >
                  {area.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {open && query.trim() && results.length === 0 ? (
          <p role="status" className="absolute z-20 mt-1 w-full rounded-lg border border-line-strong bg-panel p-3 text-sm text-fg-3">
            No matching areas. You can leave this optional field blank.
          </p>
        ) : null}
      </div>
      <p id="review-area-help" className="mt-1.5 text-[13px] leading-snug text-fg-4">
        A city or province, so others know where it applies.
      </p>
      {query.trim() && !areaCode ? (
        <p className="mt-1 text-[13px] leading-snug text-fg-4">Pick a suggestion, or clear the field to leave it blank.</p>
      ) : null}
      <FieldError id="review-area-error" message={visibleError} />
    </div>
  );
}

function PrivacyLink({ inDialog }: { inDialog: boolean }) {
  const className = "underline underline-offset-4 hover:text-fg";
  return inDialog ? (
    // A full navigation leaves the reviews pop-up.
    <a href={REVIEWS_PRIVACY_HREF} className={className}>How we use reviews</a>
  ) : (
    <Link href={REVIEWS_PRIVACY_HREF} className={className}>How we use reviews</Link>
  );
}

export function ProviderReviewForm({
  providerId,
  providerName,
  inDialog,
  backHref,
}: {
  providerId: string;
  providerName: string;
  inDialog: boolean;
  backHref: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(postReview, INITIAL_STATE);
  const [topic, setTopic] = useState<ReviewTopic | "">("");
  const [topicTouched, setTopicTouched] = useState(false);
  const [body, setBody] = useState("");
  const [bodyTouched, setBodyTouched] = useState(false);

  if (state.status === "sent") {
    return (
      <section
        role="status"
        aria-live="polite"
        className={`rounded-xl border border-line bg-surface p-5 sm:p-6 ${inDialog ? "m-4 sm:m-7" : "mx-auto mt-8 max-w-[640px]"}`}
      >
        <span aria-hidden="true" className="text-lg text-fg">✓</span>
        <h2 className="mt-2 font-[590] text-fg">Thanks. Your review will appear once it has been checked.</h2>
        {inDialog ? (
          <Link
            href={backHref}
            replace
            className="mt-4 inline-flex min-h-11 items-center text-sm text-fg underline underline-offset-4"
          >
            Back to {providerName} reviews
          </Link>
        ) : (
          <>
            {/* Full navigation avoids turning this direct page into the intercepted modal route. */}
            <a href={backHref} className="mt-4 inline-flex min-h-11 items-center text-sm text-fg underline underline-offset-4">
              Back to {providerName} reviews
            </a>
          </>
        )}
      </section>
    );
  }

  const topicError = topic
    ? undefined
    : fieldError(state, "topic") ?? (topicTouched ? "Choose what your review is about." : undefined);
  const bodyError = body.trim()
    ? undefined
    : fieldError(state, "body") ?? (bodyTouched ? "Write about your experience." : undefined);
  const areaError = fieldError(state, "areaCode");
  const nameError = fieldError(state, "displayName");
  const providerError = fieldError(state, "providerId");
  const countClass = body.length > REVIEW_BODY_MAX_LENGTH * 0.9 ? "text-fg" : "text-fg-4";

  return (
    <form
      action={formAction}
      noValidate
      className={`w-full ${inDialog ? "flex min-h-full flex-col" : "mx-auto max-w-[640px]"}`}
    >
      <input type="hidden" name="providerId" value={providerId} />
      <input type="hidden" name="website" value="" />

      <div className={inDialog ? "px-4 pt-4 sm:px-7" : "pt-7 md:pt-10"}>
        <div className="space-y-5">
          <fieldset
            aria-describedby={topicError ? "review-topic-error" : undefined}
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (!(next instanceof Node) || !event.currentTarget.contains(next)) setTopicTouched(true);
            }}
          >
            <legend className="text-[13px] font-medium text-fg-2">What&rsquo;s it about?</legend>
            <div className="mt-2 grid grid-cols-5 gap-1.5 sm:gap-2">
              {REVIEW_TOPICS.map((option) => (
                <label
                  key={option}
                  className={`${CHOICE} ${topic === option ? "border-line-strong bg-selected font-[590] text-fg" : ""}`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="topic"
                    value={option}
                    required
                    checked={topic === option}
                    onChange={() => {
                      setTopic(option);
                      setTopicTouched(false);
                    }}
                  />
                  {REVIEW_TOPIC_LABELS[option]}
                </label>
              ))}
            </div>
            <FieldError id="review-topic-error" message={topicError} />
          </fieldset>

          <div>
            <label htmlFor="review-body" className="text-[13px] font-medium text-fg-2">Your review</label>
            <textarea
              id="review-body"
              name="body"
              rows={6}
              required
              maxLength={REVIEW_BODY_MAX_LENGTH}
              value={body}
              onChange={(event) => {
                setBody(event.target.value.slice(0, REVIEW_BODY_MAX_LENGTH));
                setBodyTouched(false);
              }}
              onBlur={() => setBodyTouched(true)}
              aria-invalid={Boolean(bodyError)}
              aria-describedby={`review-body-count${bodyError ? " review-body-error" : ""}`}
              className={`mt-1.5 min-h-36 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-fg placeholder:text-fg-4 hover:border-line-strong focus-visible:border-fg-4 focus-visible:outline-none ${
                bodyError ? "border-fg-2" : ""
              }`}
            />
            <div className="mt-1 flex justify-end">
              <p id="review-body-count" aria-live="polite" className={`text-xs tabular-nums ${countClass}`}>
                {Math.min(body.length, REVIEW_BODY_MAX_LENGTH)} / {REVIEW_BODY_MAX_LENGTH}
              </p>
            </div>
            <FieldError id="review-body-error" message={bodyError} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AreaCombobox error={areaError} />
            <div>
              <label htmlFor="review-name" className="text-[13px] font-medium text-fg-2">
                Name <span className="text-fg-4">· optional</span>
              </label>
              <input
                id="review-name"
                name="displayName"
                type="text"
                maxLength={REVIEW_NAME_MAX_LENGTH}
                placeholder="Anonymous"
                aria-invalid={Boolean(nameError)}
                aria-describedby={`review-name-help${nameError ? " review-name-error" : ""}`}
                className={`${FIELD} ${nameError ? "border-fg-2" : ""}`}
              />
              <p id="review-name-help" className="mt-1.5 text-[13px] leading-snug text-fg-4">
                Leave blank to post as Anonymous.
              </p>
              <FieldError id="review-name-error" message={nameError} />
            </div>
          </div>

          {providerError ? <FieldError id="review-provider-error" message={providerError} /> : null}
          {fieldError(state, "form") ? <FieldError id="review-form-error" message={fieldError(state, "form")} /> : null}
          {state.status === "error" ? (
            <p role="alert" className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-fg-2">
              {state.message}
            </p>
          ) : null}
        </div>
      </div>

      <footer
        className={`flex flex-col-reverse gap-3 border-t border-line-soft bg-panel py-4 pt-5 max-md:sticky max-md:bottom-0 max-md:-mx-4 max-md:px-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-7 sm:py-5 ${
          inDialog ? "mt-auto px-4" : "mt-8"
        }`}
      >
        <p className="text-[13px] leading-relaxed text-fg-3">
          Reviews appear once they&rsquo;ve been checked. Leave out your number and address.{" "}
          <PrivacyLink inDialog={inDialog} />
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-lg bg-fg px-5 text-sm font-[590] text-canvas hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 sm:w-auto"
        >
          {pending ? "Posting…" : "Post review"}
        </button>
      </footer>
    </form>
  );
}
