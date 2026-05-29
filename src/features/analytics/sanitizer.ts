import type { AnalyticsProperties } from "@/features/analytics/types";

const SAFE_ANALYTICS_KEYS = new Set([
  "actual_duration_seconds",
  "area",
  "answers_count",
  "average_text_length",
  "bad_cards_count",
  "board_id",
  "cards_count",
  "cards_count_after_create",
  "cards_total",
  "column",
  "created_from",
  "duration_minutes",
  "duration_ms",
  "duration_seconds",
  "elapsed_seconds",
  "error_message_safe",
  "error_type",
  "export_format",
  "exported",
  "feedback_submissions_count",
  "form_id",
  "from_column",
  "good_cards_count",
  "has_feedback_form",
  "has_rating",
  "improvement_cards_count",
  "new_text_length",
  "old_text_length",
  "operation",
  "participants_count",
  "planned_duration_seconds",
  "previous_remaining_seconds",
  "remaining_seconds",
  "role",
  "route",
  "template_type",
  "text_length",
  "to_column",
]);

const SENSITIVE_KEY_PARTS = new Set([
  "answer",
  "author",
  "content",
  "email",
  "message",
  "name",
  "password",
  "secret",
  "text",
  "token",
]);

export function sanitizeAnalyticsProperties(
  properties: AnalyticsProperties,
): AnalyticsProperties {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([key]) => !isSensitiveAnalyticsKey(key))
      .map(([key, value]) => [key, sanitizeValue(value)]),
  );
}

function isSensitiveAnalyticsKey(key: string) {
  if (SAFE_ANALYTICS_KEYS.has(key)) {
    return false;
  }

  return splitAnalyticsKey(key).some((part) => SENSITIVE_KEY_PARTS.has(part));
}

function splitAnalyticsKey(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function sanitizeValue(value: AnalyticsProperties[string]) {
  if (typeof value !== "string") {
    return value;
  }

  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu, "[redacted-email]")
    .replace(/(token|secret|password|key)=([^&\s]+)/giu, "$1=[redacted]")
    .slice(0, 180);
}
