import { afterEach, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { useBoardQuery } from "@/features/board/hooks/use-board-query";
import type {
  BoardAggregate,
  ParticipantRole,
} from "@/features/board/model/types";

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

describe("useBoardQuery", () => {
  it("drops older silent reload responses after a newer one was applied", async () => {
    const initialLoad = createDeferred<BoardAggregate>();
    const staleReload = createDeferred<BoardAggregate>();
    const freshReload = createDeferred<BoardAggregate>();
    const pending = [initialLoad, staleReload, freshReload];
    const calls: Array<{ boardId: string; role: ParticipantRole }> = [];
    const fetchBoard = (boardId: string, role: ParticipantRole = "unknown") => {
      calls.push({ boardId, role });
      const nextResponse = pending.shift();

      if (!nextResponse) {
        return Promise.reject(new Error("Unexpected board fetch."));
      }

      return nextResponse.promise;
    };
    const { result } = renderHook(() =>
      useBoardQuery("board_1", "participant", { fetchBoard }),
    );

    await act(async () => {
      initialLoad.resolve(makeAggregate("initial"));
      await initialLoad.promise;
    });
    await waitFor(() => {
      assert.equal(result.current.aggregate?.board.title, "initial");
    });

    const stalePromise = result.current.reload(true);
    const freshPromise = result.current.reload(true);

    assert.deepEqual(calls, [
      { boardId: "board_1", role: "participant" },
      { boardId: "board_1", role: "participant" },
      { boardId: "board_1", role: "participant" },
    ]);

    await act(async () => {
      freshReload.resolve(makeAggregate("fresh"));
      await freshPromise;
    });
    await waitFor(() => {
      assert.equal(result.current.aggregate?.board.title, "fresh");
    });

    await act(async () => {
      staleReload.resolve(makeAggregate("stale"));
      await stalePromise;
    });

    assert.equal(result.current.aggregate?.board.title, "fresh");
  });
});

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

function createDeferred<T>(): Deferred<T> {
  let resolve: Deferred<T>["resolve"] = () => undefined;
  let reject: Deferred<T>["reject"] = () => undefined;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });

  return {
    promise,
    resolve,
    reject,
  };
}

function makeAggregate(title: string): BoardAggregate {
  return {
    board: {
      id: "board_1",
      title,
      createdAt: "2026-05-14T00:00:00.000Z",
      updatedAt: "2026-05-14T00:00:00.000Z",
      date: "2026-05-14T00:00:00.000Z",
      status: "active",
      settings: {
        templateType: "qa_retro_default",
        defaultTimerMinutes: 10,
      },
      timerState: {
        durationSeconds: 600,
        remainingSeconds: 600,
        status: "idle",
      },
      musicState: {
        status: "stopped",
      },
      exported: false,
    },
    cards: [],
    musicTracks: [],
    participantsCount: 1,
    feedbackSubmissionsCount: 0,
  };
}
