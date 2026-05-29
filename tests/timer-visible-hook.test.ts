import { afterEach, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createIdleTimer } from "@/features/timer/model/timer";
import { useVisibleTimer } from "@/features/timer/hooks/use-visible-timer";
import type { TimerState } from "@/features/board/model/types";

let act: typeof import("@testing-library/react").act;
let cleanup: typeof import("@testing-library/react").cleanup;
let renderHook: typeof import("@testing-library/react").renderHook;
let waitFor: typeof import("@testing-library/react").waitFor;

before(async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: dom.window,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: dom.window.document,
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: dom.window.navigator,
  });

  ({ act, cleanup, renderHook, waitFor } =
    await import("@testing-library/react"));
});

afterEach(() => {
  cleanup();
});

describe("useVisibleTimer", () => {
  it("preserves edited duration when polling returns the same persisted duration", async () => {
    const initialTimer = createIdleTimer(600);
    const onComplete = async () => undefined;
    const { result, rerender } = renderHook(
      ({ timer }) => useVisibleTimer(timer, onComplete),
      {
        initialProps: {
          timer: initialTimer,
        },
      },
    );

    act(() => {
      result.current.setDurationMinutes(7);
    });

    assert.equal(result.current.durationMinutes, 7);

    rerender({
      timer: {
        ...initialTimer,
      },
    });

    assert.equal(result.current.durationMinutes, 7);

    rerender({
      timer: createIdleTimer(900),
    });

    await waitFor(() => {
      assert.equal(result.current.durationMinutes, 15);
    });
  });

  it("sends completion once and re-arms after reset", async () => {
    let completionCalls = 0;
    const onComplete = async () => {
      completionCalls += 1;
    };
    const expiredRunningTimer = createExpiredRunningTimer();
    const { rerender } = renderHook(
      ({ timer }) => useVisibleTimer(timer, onComplete),
      {
        initialProps: {
          timer: expiredRunningTimer,
        },
      },
    );

    await waitFor(() => {
      assert.equal(completionCalls, 1);
    });

    rerender({
      timer: {
        ...expiredRunningTimer,
      },
    });
    await wait(20);
    assert.equal(completionCalls, 1);

    rerender({
      timer: createIdleTimer(60),
    });
    rerender({
      timer: createExpiredRunningTimer(),
    });

    await waitFor(() => {
      assert.equal(completionCalls, 2);
    });
  });
});

function createExpiredRunningTimer(): TimerState {
  return {
    durationSeconds: 60,
    remainingSeconds: 1,
    status: "running",
    startedAt: "2000-01-01T00:00:00.000Z",
  };
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
