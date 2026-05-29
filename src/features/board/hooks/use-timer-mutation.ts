"use client";

import * as React from "react";
import { updateTimer as updateTimerRequest } from "@/features/board/actions/board-api";
import { captureBoardError } from "@/features/board/lib/capture-board-error";
import type { BoardAggregate, TimerAction } from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import {
  deriveTimerState,
  getElapsedSeconds,
} from "@/features/timer/model/timer";

type UseTimerMutationInput = {
  boardId: string;
  aggregate: BoardAggregate | null;
  setAggregate: React.Dispatch<React.SetStateAction<BoardAggregate | null>>;
  onTimerReset: () => void;
};

export function useTimerMutation({
  boardId,
  aggregate,
  setAggregate,
  onTimerReset,
}: UseTimerMutationInput) {
  return React.useCallback(
    async (action: TimerAction, durationSeconds?: number) => {
      const previousTimer = aggregate?.board.timerState;

      try {
        const nextAggregate = await updateTimerRequest({
          boardId,
          action,
          durationSeconds,
        });
        setAggregate(nextAggregate);
        const timer = nextAggregate.board.timerState;

        if (action === "start") {
          safeCapture(AnalyticsEvent.RetroTimerStarted, {
            board_id: boardId,
            duration_seconds: timer.durationSeconds,
          });
        }

        if (action === "pause" && previousTimer) {
          const derivedPrevious = deriveTimerState(previousTimer);
          safeCapture(AnalyticsEvent.RetroTimerPaused, {
            board_id: boardId,
            elapsed_seconds: getElapsedSeconds(previousTimer),
            remaining_seconds: derivedPrevious.remainingSeconds,
          });
        }

        if (action === "resume") {
          safeCapture(AnalyticsEvent.RetroTimerResumed, {
            board_id: boardId,
            remaining_seconds: timer.remainingSeconds,
          });
        }

        if (action === "reset" && previousTimer) {
          safeCapture(AnalyticsEvent.RetroTimerReset, {
            board_id: boardId,
            previous_remaining_seconds:
              deriveTimerState(previousTimer).remainingSeconds,
            duration_seconds: timer.durationSeconds,
          });
          onTimerReset();
        }
      } catch (error) {
        captureBoardError(error, boardId, "timer");
        throw error;
      }
    },
    [aggregate?.board.timerState, boardId, onTimerReset, setAggregate],
  );
}
