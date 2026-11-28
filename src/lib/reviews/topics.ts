/** What a review is about. One short word each, the same everywhere in the UI. */
export const REVIEW_TOPICS = ["SIGNAL", "SPEED", "SERVICE", "LOAD", "OTHER"] as const;

export type ReviewTopic = (typeof REVIEW_TOPICS)[number];

export const REVIEW_TOPIC_LABELS: Record<ReviewTopic, string> = {
  SIGNAL: "Signal",
  SPEED: "Speed",
  SERVICE: "Service",
  LOAD: "Load",
  OTHER: "Other",
};
