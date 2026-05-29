import { afterEach, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { useMusicPlayer } from "@/features/music/hooks/use-music-player";
import type { MusicPlaybackState } from "@/features/music/model/types";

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

describe("useMusicPlayer", () => {
  it("requires sound enablement, exposes volume and stops hidden audio", async () => {
    let playCalls = 0;
    let pauseCalls = 0;
    const audio = document.createElement("audio");
    const playing: MusicPlaybackState = {
      status: "playing",
      trackId: "music_1",
      startedAt: new Date(Date.now() - 5000).toISOString(),
    };
    const stopped: MusicPlaybackState = {
      status: "stopped",
    };

    Object.defineProperty(audio, "duration", {
      configurable: true,
      value: 10,
    });
    Object.defineProperty(audio, "play", {
      configurable: true,
      value: async () => {
        playCalls += 1;
      },
    });
    Object.defineProperty(audio, "pause", {
      configurable: true,
      value: () => {
        pauseCalls += 1;
      },
    });
    Object.defineProperty(audio, "load", {
      configurable: true,
      value: () => undefined,
    });

    const initialProps: { state: MusicPlaybackState } = {
      state: playing,
    };
    const { result, rerender } = renderHook(
      ({ state }: { state: MusicPlaybackState }) => useMusicPlayer(state),
      {
        initialProps,
      },
    );

    act(() => {
      result.current.audioRef.current = audio;
    });
    rerender({ state: { ...playing } });

    await waitFor(() => {
      assert.equal(result.current.playbackBlocked, true);
    });
    assert.equal(playCalls, 0);
    assert.equal(audio.src.endsWith("/api/music-tracks/music_1/file"), true);

    await act(async () => {
      await result.current.enableSound();
    });

    assert.equal(result.current.soundEnabled, true);
    assert.ok(playCalls >= 1);

    act(() => {
      result.current.setVolume(25);
      result.current.setMuted(true);
    });

    await waitFor(() => {
      assert.equal(audio.volume, 0.25);
      assert.equal(audio.muted, true);
    });

    rerender({ state: stopped });

    await waitFor(() => {
      assert.equal(pauseCalls, 1);
    });
  });
});
