"use client";

import * as React from "react";
import { toast } from "sonner";
import { completeBoard } from "@/features/board/actions/board-api";
import { captureBoardError } from "@/features/board/lib/capture-board-error";
import { buildCompletionSummary } from "@/features/board/model/selectors";
import type { BoardAggregate } from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import { messages } from "@/shared/messages";

type UseCompleteRetroMutationInput = {
  boardId: string;
  setAggregate: React.Dispatch<React.SetStateAction<BoardAggregate | null>>;
};

export function useCompleteRetroMutation({
  boardId,
  setAggregate,
}: UseCompleteRetroMutationInput) {
  return React.useCallback(async () => {
    try {
      const nextAggregate = await completeBoard(boardId);
      setAggregate(nextAggregate);
      safeCapture(
        AnalyticsEvent.RetroCompleted,
        buildCompletionSummary(nextAggregate),
      );
      toast.success(messages.board.completeSuccess);
    } catch (error) {
      captureBoardError(error, boardId, "board");
      throw error;
    }
  }, [boardId, setAggregate]);
}
