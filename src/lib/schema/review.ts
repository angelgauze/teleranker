import { z } from "zod";
import { isAreaCode } from "../reviews/areas";
import { REVIEW_TOPICS } from "../reviews/topics";

/**
 * Review submission schema (AGENTS.md section 3, "User-submitted reviews").
 * Reviews are about a provider's service, not a promo.
 *
 * - A topic is required; the area is optional and must be a PSGC code from
 *   src/lib/reviews/areas.json (a blank area is stored as `undefined`).
 * - The display name is optional; a blank or whitespace-only name is treated
 *   as anonymous and stored as `undefined`, never as an empty string.
 * - The body is limited to 400 characters after trimming.
 * - This schema must be reused on the server; client-side checks alone are
 *   not sufficient.
 */

export const REVIEW_BODY_MAX_LENGTH = 400;
export const REVIEW_NAME_MAX_LENGTH = 80;

const blankToUndefined = (value: string | undefined) => (value ? value : undefined);

export const reviewInputSchema = z.object({
  providerId: z.string().trim().min(1).max(64),
  topic: z.enum(REVIEW_TOPICS),
  areaCode: z
    .string()
    .trim()
    .optional()
    .transform(blankToUndefined)
    .refine((code) => code === undefined || isAreaCode(code), { message: "Pick an area from the list" }),
  displayName: z.string().trim().max(REVIEW_NAME_MAX_LENGTH).optional().transform(blankToUndefined),
  body: z.string().trim().min(1).max(REVIEW_BODY_MAX_LENGTH),
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;
