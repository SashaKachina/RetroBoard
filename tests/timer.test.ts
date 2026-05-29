import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createIdleTimer,
  deriveTimerState,
  getElapsedSeconds,
  pauseTimer,
  resetTimer,
  resumeTimer,
  startTimer,
  applyTimerAction,
} from "@/features/timer/model/timer";

describe("timer helpers", () => {
  it("derives remaining time for a running timer", () => {
    const started = startTimer(300, new Date("2026-01-01T00:00:00.000Z"));
    const derived = deriveTimerState(
      started,
      new Date("2026-01-01T00:01:10.000Z"),
    );

    assert.equal(derived.remainingSeconds, 230);
    assert.equal(derived.status, "running");
  });

  it("marks timer completed when elapsed time exceeds remaining time", () => {
    const started = startTimer(60, new Date("2026-01-01T00:00:00.000Z"));
    const derived = deriveTimerState(
      started,
      new Date("2026-01-01T00:02:00.000Z"),
    );

    assert.equal(derived.remainingSeconds, 0);
    assert.equal(derived.status, "completed");
  });

  it("pauses, resumes and resets", () => {
    const started = startTimer(600, new Date("2026-01-01T00:00:00.000Z"));
    const paused = pauseTimer(started, new Date("2026-01-01T00:02:00.000Z"));
    const resumed = resumeTimer(paused, new Date("2026-01-01T00:03:00.000Z"));
    const reset = resetTimer(900);

    assert.equal(paused.status, "paused");
    assert.equal(paused.remainingSeconds, 480);
    assert.equal(resumed.status, "running");
    assert.equal(resumed.remainingSeconds, 480);
    assert.equal(reset.remainingSeconds, 900);
    assert.equal(reset.status, "idle");
  });

  it("keeps completed timers completed when pause is requested", () => {
    const completed = deriveTimerState(
      startTimer(60, new Date("2026-01-01T00:00:00.000Z")),
      new Date("2026-01-01T00:02:00.000Z"),
    );
    const paused = pauseTimer(completed, new Date("2026-01-01T00:03:00.000Z"));

    assert.equal(paused.status, "completed");
    assert.equal(paused.remainingSeconds, 0);
  });

  it("ignores resume when timer is not paused", () => {
    const idle = createIdleTimer(300);
    const resumedIdle = resumeTimer(idle, new Date("2026-01-01T00:00:00.000Z"));

    assert.deepEqual(resumedIdle, idle);
  });

  it("computes elapsed seconds from the derived running state", () => {
    const started = startTimer(300, new Date("2026-01-01T00:00:00.000Z"));

    assert.equal(
      getElapsedSeconds(started, new Date("2026-01-01T00:01:30.000Z")),
      90,
    );
  });

  it("applies complete action with a zero remaining timer", () => {
    const completed = applyTimerAction(createIdleTimer(300), {
      action: "complete",
    });

    assert.equal(completed.status, "completed");
    assert.equal(completed.remainingSeconds, 0);
    assert.equal(completed.durationSeconds, 300);
    assert.equal(completed.startedAt, undefined);
    assert.equal(completed.pausedAt, undefined);
  });

  it("applies pause action without counting elapsed time twice", () => {
    const paused = applyTimerAction(
      startTimer(300, new Date("2026-01-01T00:00:00.000Z")),
      { action: "pause" },
      new Date("2026-01-01T00:01:30.000Z"),
    );

    assert.equal(paused.status, "paused");
    assert.equal(paused.remainingSeconds, 210);
    assert.equal(paused.startedAt, undefined);
    assert.equal(paused.pausedAt, "2026-01-01T00:01:30.000Z");
  });

  it("applies reset action with a new duration", () => {
    const reset = applyTimerAction(startTimer(300), {
      action: "reset",
      durationSeconds: 900,
    });

    assert.deepEqual(reset, {
      durationSeconds: 900,
      remainingSeconds: 900,
      status: "idle",
    });
  });
});
