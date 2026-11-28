"use server";

import { describeError } from "@/lib/db/errors";
import { getPrismaClient } from "@/lib/db/client";
import { createReport } from "@/lib/db/reports";
import { createReview } from "@/lib/db/reviews";
import { reportInputSchema } from "@/lib/schema/report";
import { reviewInputSchema } from "@/lib/schema/review";

/**
 * Public form actions for reviews (of a provider) and reports (of a promo).
 * The public pages are built separately; their forms post here. Input is
 * validated with the shared Zod schemas, never trusted from the browser.
 *
 * Each form includes a hidden "website" field that people never fill in.
 * When it has a value the submission is from a bot: it is dropped, but the
 * reply looks like success so the bot learns nothing.
 */

export type FormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "invalid"; fieldErrors: Record<string, string> }
  | { status: "error"; message: string };

const isBot = (form: FormData) => String(form.get("website") ?? "").trim() !== "";

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

const TRY_AGAIN = "That didn't go through. Please try again in a moment.";

/** Saves a review of a provider's service as Pending. */
export async function postReview(_previous: FormState, form: FormData): Promise<FormState> {
  if (isBot(form)) return { status: "sent" };
  const parsed = reviewInputSchema.safeParse({
    providerId: form.get("providerId"),
    topic: form.get("topic"),
    areaCode: form.get("areaCode") ?? undefined,
    displayName: form.get("displayName") ?? undefined,
    body: form.get("body"),
  });
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error.issues) };
  try {
    const provider = await getPrismaClient().provider.findUnique({ where: { id: parsed.data.providerId }, select: { id: true } });
    if (!provider) return { status: "invalid", fieldErrors: { providerId: "This provider isn't listed." } };
    await createReview(parsed.data);
    return { status: "sent" };
  } catch (error) {
    console.error("Failed to save a review:", describeError(error).message);
    return { status: "error", message: TRY_AGAIN };
  }
}

/** Saves a report about a promo with a copy of its listed values. */
export async function sendReport(_previous: FormState, form: FormData): Promise<FormState> {
  if (isBot(form)) return { status: "sent" };
  const parsed = reportInputSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error.issues) };
  try {
    const saved = await createReport(parsed.data);
    if (!saved) return { status: "invalid", fieldErrors: { promoId: "This promo isn't listed any more." } };
    return { status: "sent" };
  } catch (error) {
    console.error("Failed to save a report:", describeError(error).message);
    return { status: "error", message: TRY_AGAIN };
  }
}
