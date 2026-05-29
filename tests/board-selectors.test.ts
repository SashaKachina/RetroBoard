import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCompletionSummary,
  getCardCounts,
  getCardsByColumn,
} from "@/features/board/model/selectors";
import type { BoardAggregate, RetroCard } from "@/features/board/model/types";

const baseCards: RetroCard[] = [
  {
    id: "1",
    boardId: "board",
    column: "bad",
    text: "Bad",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    order: 2,
  },
  {
    id: "2",
    boardId: "board",
    column: "good",
    text: "Good",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    order: 1,
  },
  {
    id: "3",
    boardId: "board",
    column: "bad",
    text: "Bad first",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    order: 1,
  },
];

describe("board selectors", () => {
  it("counts cards by column", () => {
    assert.deepEqual(getCardCounts(baseCards), {
      total: 3,
      good: 1,
      bad: 2,
      improvement: 0,
    });
  });

  it("groups cards in stable order", () => {
    assert.deepEqual(
      getCardsByColumn(baseCards).bad.map((card) => card.id),
      ["3", "1"],
    );
  });

  it("builds a privacy-safe completion summary", () => {
    const aggregate: BoardAggregate = {
      board: {
        id: "board",
        title: "Sensitive title is not included",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:30:00.000Z",
        date: "2026-01-01T00:00:00.000Z",
        status: "completed",
        settings: {
          templateType: "qa_retro_default",
          defaultTimerMinutes: 10,
        },
        timerState: {
          durationSeconds: 600,
          remainingSeconds: 0,
          status: "completed",
        },
        musicState: {
          status: "stopped",
        },
        exported: true,
      },
      cards: baseCards,
      musicTracks: [],
      participantsCount: 4,
      feedbackSubmissionsCount: 2,
    };

    assert.deepEqual(buildCompletionSummary(aggregate), {
      board_id: "board",
      duration_minutes: 30,
      participants_count: 4,
      cards_total: 3,
      good_cards_count: 1,
      bad_cards_count: 2,
      improvement_cards_count: 0,
      exported: true,
      feedback_submissions_count: 2,
    });
  });
});
