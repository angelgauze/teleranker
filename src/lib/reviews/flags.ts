/**
 * Hints for the admin queue: a review that contains a phone number or a link
 * is flagged so an admin looks at it first. Flags never accept or reject a
 * review on their own, so a false hint costs only a second look.
 */

export const REVIEW_FLAGS = ["PHONE_NUMBER", "LINK"] as const;
export type ReviewFlag = (typeof REVIEW_FLAGS)[number];

export const REVIEW_FLAG_LABELS: Record<ReviewFlag, string> = {
  PHONE_NUMBER: "Phone number",
  LINK: "Link",
};

/**
 * Philippine mobile numbers ("0917 123 4567", "+63 917-123-4567",
 * "639171234567") and any other run of 10 or more digits, allowing spaces,
 * dots and dashes between them. Short numbers such as "5G", "₱99" or
 * "30 days" are never matched.
 */
const PHONE = /(?:\+?63|0)?\s?9\d{2}[\s.-]?\d{3}[\s.-]?\d{4}\b|\d(?:[\s.-]?\d){9,}/;

/** Web addresses: a scheme, "www.", or a word followed by a common top-level domain. */
const LINK =
  /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(?:com|net|org|ph|io|co|me|ly|gg|xyz|info|biz|shop|link|app|site|online)\b/i;

export function detectFlags(text: string): ReviewFlag[] {
  const flags: ReviewFlag[] = [];
  if (PHONE.test(text)) flags.push("PHONE_NUMBER");
  if (LINK.test(text)) flags.push("LINK");
  return flags;
}
