"use client";

import * as React from "react";
import { createFeedbackForm } from "@/features/board/actions/board-api";
import { captureBoardError } from "@/features/board/lib/capture-board-error";
import type { BoardAggregate } from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";

type UseFeedbackFormMutationInput = {
  boardId: string;
  aggregate: BoardAggregate | null;
  setAggregate: React.Dispatch<React.SetStateAction<BoardAggregate | null>>;
};

export function useFeedbackFormMutation({
  boardId,
  aggregate,
  setAggregate,
}: UseFeedbackFormMutationInput) {
  return React.useCallback(async () => {
    try {
      const hadForm = Boolean(aggregate?.feedbackForm);
      const nextAggregate = await createFeedbackForm(boardId);
      setAggregate(nextAggregate);

      if (!hadForm && nextAggregate.feedbackForm) {
        safeCapture(AnalyticsEvent.FeedbackFormCreated, {
          board_id: boardId,
          form_id: nextAggregate.feedbackForm.id,
        });
      }

      return nextAggregate.feedbackForm;
    } catch (error) {
      captureBoardError(error, boardId, "feedback_form");
      throw error;
    }
  }, [aggregate?.feedbackForm, boardId, setAggregate]);
}
