"use client";

import * as React from "react";
import { Pause, Play, RotateCcw, TimerReset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import type { TimerAction, TimerState } from "@/features/board/model/types";
import { useVisibleTimer } from "@/features/timer/hooks/use-visible-timer";
import { formatDuration } from "@/shared/lib/utils";

type TimerPanelProps = {
  timerState: TimerState;
  disabled?: boolean;
  onTimerAction: (
    action: TimerAction,
    durationSeconds?: number,
  ) => Promise<void>;
};

export function TimerPanel({
  timerState,
  disabled,
  onTimerAction,
}: TimerPanelProps) {
  const completeTimer = React.useCallback(
    () => onTimerAction("complete"),
    [onTimerAction],
  );
  const { durationMinutes, setDurationMinutes, visibleTimer, progress } =
    useVisibleTimer(timerState, completeTimer);

  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase text-muted-foreground">
              Brainstorm timer
            </div>
            <div
              className="mt-1 font-mono text-2xl font-semibold tabular-nums"
              data-testid="timer-display"
            >
              {formatDuration(visibleTimer.remainingSeconds)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {visibleTimer.status === "running" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onTimerAction("pause")}
                disabled={disabled}
              >
                <Pause className="size-4" />
                Pause
              </Button>
            ) : visibleTimer.status === "paused" ? (
              <Button
                type="button"
                size="sm"
                onClick={() => onTimerAction("resume")}
                disabled={disabled}
              >
                <Play className="size-4" />
                Resume
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => onTimerAction("start", durationMinutes * 60)}
                disabled={disabled}
              >
                <Play className="size-4" />
                Start
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onTimerAction("reset", durationMinutes * 60)}
              disabled={disabled}
            >
              <RotateCcw className="size-4" />
              Reset
            </Button>
          </div>
        </div>
        <Progress value={progress} className="mt-3" />
        <div className="mt-3 grid gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <TimerReset className="size-3.5" />
              Duration
            </span>
            <span>{durationMinutes} min</span>
          </div>
          <Slider
            value={[durationMinutes]}
            min={1}
            max={60}
            step={1}
            disabled={disabled || visibleTimer.status === "running"}
            onValueChange={(value) =>
              setDurationMinutes(value[0] ?? durationMinutes)
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}
