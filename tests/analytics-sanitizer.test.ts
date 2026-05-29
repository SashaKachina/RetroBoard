import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import { sanitizeAnalyticsProperties } from "@/features/analytics/sanitizer";

describe("sanitizeAnalyticsProperties", () => {
  it("removes sensitive retro content and personal fields", () => {
    const result = sanitizeAnalyticsProperties({
      board_id: "board_1",
      text: "sensitive card",
      answer: "sensitive answer",
      message: "sensitive toast",
      contentPreview: "sensitive preview",
      authorName: "Alex",
      email: "alex@example.com",
      token: "abc",
      password: "secret",
      cards_count: 3,
      text_length: 14,
      old_text_length: 12,
      new_text_length: 18,
      average_text_length: 22,
      answers_count: 2,
      error_type: "NetworkError",
    });

    assert.deepEqual(result, {
      board_id: "board_1",
      cards_count: 3,
      text_length: 14,
      old_text_length: 12,
      new_text_length: 18,
      average_text_length: 22,
      answers_count: 2,
      error_type: "NetworkError",
    });
  });

  it("keeps safe error message but redacts obvious secrets", () => {
    const result = sanitizeAnalyticsProperties({
      error_message_safe: "Request failed token=abc user@example.com",
    });

    assert.equal(
      result.error_message_safe,
      "Request failed token=[redacted] [redacted-email]",
    );
  });

  it("truncates long analytics string values after redaction", () => {
    const result = sanitizeAnalyticsProperties({
      error_message_safe: `Request failed password=super-secret ${"x".repeat(220)}`,
    });

    assert.equal(typeof result.error_message_safe, "string");
    assert.equal(result.error_message_safe?.toString().length, 180);
    assert.match(result.error_message_safe.toString(), /password=\[redacted\]/);
  });

  it("does not crash when PostHog key is not configured", () => {
    assert.doesNotThrow(() =>
      safeCapture(AnalyticsEvent.RetroBoardOpened, {
        board_id: "board_1",
        role: "unknown",
        cards_count: 0,
        participants_count: 1,
      }),
    );
  });
});
