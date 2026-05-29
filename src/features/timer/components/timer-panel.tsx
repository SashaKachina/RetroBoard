"use client";

import * as React from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import type { TimerAction, TimerState } from "@/features/board/model/types";
import { useVisibleTimer } from "@/features/timer/hooks/use-visible-timer";
import { formatDuration } from "@/shared/lib/utils";
import { cn } from "@/shared/lib/utils";
import { formatMinutes, messages } from "@/shared/messages";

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

  const status = visibleTimer.status;
  const isRunning = status === "running";

  return (
    <section className="rounded-3xl border border-border/60 bg-card/85 p-5 shadow-soft backdrop-blur sm:p-6">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {messages.timer.eyebrow}
          </p>
          <div
            className={cn(
              "mt-1.5 font-mono text-[40px] font-semibold leading-none tabular-nums tracking-tightest text-foreground sm:text-5xl",
              isRunning && "text-primary",
            )}
            data-testid="timer-display"
          >
            {formatDuration(visibleTimer.remainingSeconds)}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {status === "running" ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onTimerAction("pause")}
              disabled={disabled}
              aria-label={messages.timer.pauseAriaLabel}
            >
              <Pause className="size-4" />
            </Button>
          ) : status === "paused" ? (
            <Button
              type="button"
              size="icon"
              onClick={() => onTimerAction("resume")}
              disabled={disabled}
              aria-label={messages.timer.resumeAriaLabel}
            >
              <Play className="size-4" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              onClick={() => onTimerAction("start", durationMinutes * 60)}
              disabled={disabled}
              aria-label={messages.timer.startAriaLabel}
            >
              <Play className="size-4" />
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onTimerAction("reset", durationMinutes * 60)}
            disabled={disabled}
            aria-label={messages.timer.resetAriaLabel}
          >
            <RotateCcw className="size-4" />
          </Button>
        </div>
      </div>

      <Progress value={progress} className="mt-5" />

      <div className="mt-5 grid gap-2">
        <div className="flex items-center justify-between text-xs tracking-tight text-muted-foreground">
          <span>{messages.timer.durationLabel}</span>
          <span className="font-medium tabular-nums text-foreground/80">
            {formatMinutes(durationMinutes)}
          </span>
        </div>
        <Slider
          value={[durationMinutes]}
          min={1}
          max={60}
          step={1}
          disabled={disabled || isRunning}
          onValueChange={(value) =>
            setDurationMinutes(value[0] ?? durationMinutes)
          }
        />
      </div>
    </section>
  );
}
