import type { TimerState } from "@/features/board/model/types";

export type TimerActionCommand =
  | {
      action: "start";
      durationSeconds: number;
    }
  | {
      action: "pause";
    }
  | {
      action: "resume";
    }
  | {
      action: "reset";
      durationSeconds: number;
    }
  | {
      action: "complete";
    };

export function createIdleTimer(durationSeconds: number): TimerState {
  return {
    durationSeconds,
    remainingSeconds: durationSeconds,
    status: "idle",
  };
}

export function deriveTimerState(
  state: TimerState,
  now = new Date(),
): TimerState {
  if (state.status !== "running" || !state.startedAt) {
    return state;
  }

  const elapsedSeconds = Math.max(
    0,
    Math.floor((now.getTime() - new Date(state.startedAt).getTime()) / 1000),
  );
  const remainingSeconds = Math.max(0, state.remainingSeconds - elapsedSeconds);

  if (remainingSeconds <= 0) {
    return {
      ...state,
      remainingSeconds: 0,
      status: "completed",
    };
  }

  return {
    ...state,
    remainingSeconds,
  };
}

export function startTimer(
  durationSeconds: number,
  now = new Date(),
): TimerState {
  return {
    durationSeconds,
    remainingSeconds: durationSeconds,
    status: "running",
    startedAt: now.toISOString(),
  };
}

export function pauseTimer(state: TimerState, now = new Date()): TimerState {
  const derived = deriveTimerState(state, now);

  if (derived.status === "completed") {
    return derived;
  }

  return {
    ...derived,
    status: "paused",
    pausedAt: now.toISOString(),
    startedAt: undefined,
  };
}

export function resumeTimer(state: TimerState, now = new Date()): TimerState {
  if (state.status !== "paused") {
    return state;
  }

  return {
    ...state,
    status: "running",
    startedAt: now.toISOString(),
    pausedAt: undefined,
  };
}

export function resetTimer(durationSeconds: number): TimerState {
  return {
    durationSeconds,
    remainingSeconds: durationSeconds,
    status: "idle",
  };
}

export function getElapsedSeconds(state: TimerState, now = new Date()) {
  const derived = deriveTimerState(state, now);
  return Math.max(0, derived.durationSeconds - derived.remainingSeconds);
}

export function applyTimerAction(
  timerState: TimerState,
  input: TimerActionCommand,
  now = new Date(),
): TimerState {
  if (input.action === "start") {
    return startTimer(input.durationSeconds, now);
  }

  if (input.action === "pause") {
    return pauseTimer(timerState, now);
  }

  if (input.action === "resume") {
    return resumeTimer(deriveTimerState(timerState, now), now);
  }

  if (input.action === "reset") {
    return resetTimer(input.durationSeconds);
  }

  const currentState = deriveTimerState(timerState, now);

  return {
    ...currentState,
    remainingSeconds: 0,
    status: "completed",
    startedAt: undefined,
    pausedAt: undefined,
    durationSeconds:
      currentState.durationSeconds ||
      Math.max(getElapsedSeconds(currentState, now), 0),
  };
}
