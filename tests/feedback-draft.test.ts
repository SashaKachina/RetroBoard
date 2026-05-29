import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createInitialFeedbackDraft,
  getFeedbackAnswerStats,
} from "@/features/feedback/model/feedback-draft";

describe("feedback draft helpers", () => {
  it("creates an empty anonymous feedback draft", () => {
    assert.deepEqual(createInitialFeedbackDraft(), {
      useful: "",
      uncomfortable: "",
      problems: "",
      improvements: "",
    });
  });

  it("counts only meaningful answers and keeps rating metadata separate", () => {
    const stats = getFeedbackAnswerStats({
      useful: "Helpful facilitation",
      uncomfortable: "   ",
      problems: "Slow triage",
      improvements: "",
      rating: 4,
    });

    assert.deepEqual(stats, {
      answersCount: 2,
      averageTextLength: 16,
      hasRating: true,
    });
  });

  it("returns zero stats for whitespace-only feedback without rating", () => {
    const stats = getFeedbackAnswerStats({
      useful: " ",
      uncomfortable: "\n",
      problems: "\t",
      improvements: "",
    });

    assert.deepEqual(stats, {
      answersCount: 0,
      averageTextLength: 0,
      hasRating: false,
    });
  });
});
