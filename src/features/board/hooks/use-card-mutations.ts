"use client";

import * as React from "react";
import {
  createCard as createCardRequest,
  deleteCard as deleteCardRequest,
  moveCard as moveCardRequest,
  updateCard as updateCardRequest,
} from "@/features/board/actions/board-api";
import { captureBoardError } from "@/features/board/lib/capture-board-error";
import type { BoardAggregate, BoardColumn } from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";

type UseCardMutationsInput = {
  boardId: string;
  aggregate: BoardAggregate | null;
  setAggregate: React.Dispatch<React.SetStateAction<BoardAggregate | null>>;
};

export function useCardMutations({
  boardId,
  aggregate,
  setAggregate,
}: UseCardMutationsInput) {
  const createCard = React.useCallback(
    async (column: BoardColumn, text: string, authorName?: string) => {
      const previous = aggregate;

      try {
        const nextAggregate = await createCardRequest({
          boardId,
          column,
          text,
          authorName,
        });
        setAggregate(nextAggregate);
        safeCapture(AnalyticsEvent.RetroCardCreated, {
          board_id: boardId,
          column,
          text_length: text.length,
          cards_count_after_create: nextAggregate.cards.length,
        });
      } catch (error) {
        if (previous) {
          setAggregate(previous);
        }
        captureBoardError(error, boardId, "board");
        throw error;
      }
    },
    [aggregate, boardId, setAggregate],
  );

  const updateCard = React.useCallback(
    async (cardId: string, text: string, authorName?: string) => {
      try {
        const result = await updateCardRequest({
          boardId,
          cardId,
          text,
          authorName,
        });
        setAggregate(result.aggregate);

        if (result.previousCard && result.updatedCard) {
          safeCapture(AnalyticsEvent.RetroCardUpdated, {
            board_id: boardId,
            column: result.updatedCard.column,
            old_text_length: result.previousCard.text.length,
            new_text_length: result.updatedCard.text.length,
          });
        }
      } catch (error) {
        captureBoardError(error, boardId, "board");
        throw error;
      }
    },
    [boardId, setAggregate],
  );

  const moveCard = React.useCallback(
    async (cardId: string, toColumn: BoardColumn) => {
      try {
        const result = await moveCardRequest({ boardId, cardId, toColumn });
        setAggregate(result.aggregate);

        if (result.previousCard && result.movedCard) {
          safeCapture(AnalyticsEvent.RetroCardMoved, {
            board_id: boardId,
            from_column: result.previousCard.column,
            to_column: result.movedCard.column,
          });
        }
      } catch (error) {
        captureBoardError(error, boardId, "board");
        throw error;
      }
    },
    [boardId, setAggregate],
  );

  const deleteCard = React.useCallback(
    async (cardId: string) => {
      try {
        const result = await deleteCardRequest({ boardId, cardId });
        setAggregate(result.aggregate);

        if (result.deletedCard) {
          safeCapture(AnalyticsEvent.RetroCardDeleted, {
            board_id: boardId,
            column: result.deletedCard.column,
            text_length: result.deletedCard.text.length,
          });
        }
      } catch (error) {
        captureBoardError(error, boardId, "board");
        throw error;
      }
    },
    [boardId, setAggregate],
  );

  return {
    createCard,
    updateCard,
    moveCard,
    deleteCard,
  };
}
