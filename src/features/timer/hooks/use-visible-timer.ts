"use client";

import * as React from "react";
import type { TimerState } from "@/features/board/model/types";
import { deriveTimerState } from "@/features/timer/model/timer";

export function useVisibleTimer(
  timerState: TimerState,
  onComplete: () => Promise<void>,
) {
  const persistedDurationMinutes = Math.max(
    1,
    Math.round(timerState.durationSeconds / 60),
  );
  const [durationMinutes, setDurationMinutes] = React.useState(
    persistedDurationMinutes,
  );
  const [visibleTimer, setVisibleTimer] = React.useState(() =>
    deriveTimerState(timerState),
  );
  const completionSentRef = React.useRef(false);

  React.useEffect(() => {
    setDurationMinutes(persistedDurationMinutes);
  }, [persistedDurationMinutes]);

  React.useEffect(() => {
    setVisibleTimer(deriveTimerState(timerState));
    if (timerState.status !== "completed") {
      completionSentRef.current = false;
    }
  }, [timerState]);

  React.useEffect(() => {
    const intervalId = window.setInterval(() => {
      setVisibleTimer(deriveTimerState(timerState));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [timerState]);

  React.useEffect(() => {
    if (
      visibleTimer.status === "completed" &&
      timerState.status === "running" &&
      !completionSentRef.current
    ) {
      completionSentRef.current = true;
      void onComplete();
    }
  }, [onComplete, timerState.status, visibleTimer.status]);

  const progress =
    visibleTimer.durationSeconds > 0
      ? ((visibleTimer.durationSeconds - visibleTimer.remainingSeconds) /
          visibleTimer.durationSeconds) *
        100
      : 0;

  return {
    durationMinutes,
    setDurationMinutes,
    visibleTimer,
    progress,
  };
}
