"use client";

import * as React from "react";
import type { TimerState } from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";

export function useTimerCompletionEvent(
  boardId: string,
  timerState: TimerState | undefined,
) {
  const completedTimerCapturedRef = React.useRef(false);

  React.useEffect(() => {
    if (!timerState) {
      return;
    }

    if (
      timerState.status !== "completed" ||
      completedTimerCapturedRef.current
    ) {
      return;
    }

    completedTimerCapturedRef.current = true;
    safeCapture(AnalyticsEvent.RetroTimerCompleted, {
      board_id: boardId,
      planned_duration_seconds: timerState.durationSeconds,
      actual_duration_seconds: timerState.durationSeconds,
    });
  }, [boardId, timerState]);

  return React.useCallback(() => {
    completedTimerCapturedRef.current = false;
  }, []);
}
