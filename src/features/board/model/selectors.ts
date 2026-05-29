import {
  BOARD_COLUMNS,
  type Board,
  type BoardAggregate,
  type BoardColumn,
  type RetroCard,
} from "@/features/board/model/types";

export type CardCounts = Record<BoardColumn, number> & {
  total: number;
};

export function getCardsByColumn(cards: RetroCard[]) {
  return BOARD_COLUMNS.reduce(
    (acc, column) => {
      acc[column] = cards
        .filter((card) => card.column === column)
        .sort(
          (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt),
        );
      return acc;
    },
    {} as Record<BoardColumn, RetroCard[]>,
  );
}

export function getCardCounts(cards: RetroCard[]): CardCounts {
  const counts = BOARD_COLUMNS.reduce(
    (acc, column) => {
      acc[column] = cards.filter((card) => card.column === column).length;
      return acc;
    },
    { total: cards.length } as CardCounts,
  );

  counts.total = cards.length;
  return counts;
}

export function buildCompletionSummary(aggregate: BoardAggregate) {
  const counts = getCardCounts(aggregate.cards);
  const durationMinutes = Math.max(
    0,
    Math.round(
      (new Date(aggregate.board.updatedAt).getTime() -
        new Date(aggregate.board.createdAt).getTime()) /
        60000,
    ),
  );

  return {
    board_id: aggregate.board.id,
    duration_minutes: durationMinutes,
    participants_count: aggregate.participantsCount,
    cards_total: counts.total,
    good_cards_count: counts.good,
    bad_cards_count: counts.bad,
    improvement_cards_count: counts.improvement,
    exported: aggregate.board.exported,
    feedback_submissions_count: aggregate.feedbackSubmissionsCount,
  };
}

export function buildBoardOpenedPayload(
  board: Board,
  cards: RetroCard[],
  participantsCount: number,
  role: "facilitator" | "participant" | "unknown",
) {
  return {
    board_id: board.id,
    role,
    cards_count: cards.length,
    participants_count: participantsCount,
  };
}
