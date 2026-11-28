"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientKey, endSession, requireAdmin, signInThrottle, startSession } from "@/lib/admin/auth";
import { normalizeAdminName, readAdminConfig, verifyPasscode } from "@/lib/admin/session";
import { describeError } from "@/lib/db/errors";
import { decideReports, undoReportDecisions, type ReportDecisionUndo } from "@/lib/db/reports";
import { decideReviews, undoReviewDecisions, type ReviewDecisionUndo } from "@/lib/db/reviews";

/**
 * Admin server actions. Each one calls requireAdmin() first: a server action
 * can be called directly, so the page or proxy check is not enough.
 */

/** The typed name comes back so the form keeps it after a wrong passcode. */
export type SignInState = { error?: string; name?: string };

export async function signIn(_previous: SignInState, form: FormData): Promise<SignInState> {
  const config = readAdminConfig();
  if (!config) return { error: "Admin sign-in isn't set up on this server yet. See docs/adr/0003-admin-sign-in.md." };

  const typed = String(form.get("name") ?? "").slice(0, 80);
  const key = await clientKey();
  const waitMs = signInThrottle.waitMs(key);
  if (waitMs > 0) return { error: `Too many wrong attempts. Try again in ${Math.ceil(waitMs / 60_000)} minutes.`, name: typed };

  const name = normalizeAdminName(typed);
  if (!name) return { error: "Enter your name (up to 40 characters), so decisions show who made them.", name: typed };

  if (!verifyPasscode(String(form.get("passcode") ?? ""), config.passcodeHash)) {
    signInThrottle.fail(key);
    return { error: "Wrong passcode.", name: typed };
  }
  signInThrottle.succeed(key);
  await startSession(name, config);
  redirect("/admin/reviews");
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/admin/sign-in");
}

const ids = z.array(z.string().min(1).max(64)).min(1).max(100);
const undoRows = z
  .array(
    z.object({
      id: z.string().min(1).max(64),
      status: z.string(),
      decidedAt: z.string().nullable(),
      decidedBy: z.string().max(40).nullable(),
    }),
  )
  .min(1)
  .max(100);

export type DecisionResult<U> = { ok: true; undo: U[] } | { ok: false; message: string };

const FAILED = "That didn't save. Please try again.";

export async function decideReviewsAction(
  reviewIds: string[],
  status: "ACCEPTED" | "REJECTED",
): Promise<DecisionResult<ReviewDecisionUndo>> {
  const admin = await requireAdmin();
  const parsed = ids.safeParse(reviewIds);
  if (!parsed.success || !["ACCEPTED", "REJECTED"].includes(status)) return { ok: false, message: FAILED };
  try {
    const undo = await decideReviews(parsed.data, status, admin.name);
    revalidatePath("/admin", "layout");
    return { ok: true, undo };
  } catch (error) {
    console.error("Failed to decide reviews:", describeError(error).message);
    return { ok: false, message: FAILED };
  }
}

export async function undoReviewsAction(previous: ReviewDecisionUndo[]): Promise<{ ok: boolean }> {
  await requireAdmin();
  const parsed = undoRows.safeParse(previous);
  const statuses = ["PENDING", "ACCEPTED", "REJECTED"];
  if (!parsed.success || parsed.data.some((row) => !statuses.includes(row.status))) return { ok: false };
  try {
    await undoReviewDecisions(parsed.data as ReviewDecisionUndo[]);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Failed to undo review decisions:", describeError(error).message);
    return { ok: false };
  }
}

export async function decideReportsAction(
  reportIds: string[],
  status: "FIXED" | "DISMISSED",
): Promise<DecisionResult<ReportDecisionUndo>> {
  const admin = await requireAdmin();
  const parsed = ids.safeParse(reportIds);
  if (!parsed.success || !["FIXED", "DISMISSED"].includes(status)) return { ok: false, message: FAILED };
  try {
    const undo = await decideReports(parsed.data, status, admin.name);
    revalidatePath("/admin", "layout");
    return { ok: true, undo };
  } catch (error) {
    console.error("Failed to decide reports:", describeError(error).message);
    return { ok: false, message: FAILED };
  }
}

export async function undoReportsAction(previous: ReportDecisionUndo[]): Promise<{ ok: boolean }> {
  await requireAdmin();
  const parsed = undoRows.safeParse(previous);
  const statuses = ["OPEN", "FIXED", "DISMISSED"];
  if (!parsed.success || parsed.data.some((row) => !statuses.includes(row.status))) return { ok: false };
  try {
    await undoReportDecisions(parsed.data as ReportDecisionUndo[]);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Failed to undo report decisions:", describeError(error).message);
    return { ok: false };
  }
}
