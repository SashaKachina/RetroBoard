"use client";

import * as React from "react";
import type { MusicPlaybackState } from "@/features/music/model/types";

export function useMusicPlayer(musicState: MusicPlaybackState) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [volume, setVolume] = React.useState(70);
  const [muted, setMuted] = React.useState(false);
  const [soundEnabled, setSoundEnabled] = React.useState(false);
  const [playbackBlocked, setPlaybackBlocked] = React.useState(false);

  React.useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    audio.volume = volume / 100;
    audio.muted = muted;
  }, [muted, volume]);

  React.useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    if (musicState.status === "stopped") {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setPlaybackBlocked(false);
      return;
    }

    const source = buildMusicFileUrl(musicState.trackId);

    if (!audio.src.endsWith(source)) {
      audio.src = source;
      audio.load();
    }

    audio.loop = true;

    const syncPosition = () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
        return;
      }

      const elapsedSeconds = Math.max(
        0,
        (Date.now() - new Date(musicState.startedAt).getTime()) / 1000,
      );
      audio.currentTime = elapsedSeconds % audio.duration;
    };

    const playIfAllowed = async () => {
      if (!soundEnabled) {
        setPlaybackBlocked(true);
        return;
      }

      try {
        syncPosition();
        await audio.play();
        setPlaybackBlocked(false);
      } catch {
        setPlaybackBlocked(true);
      }
    };

    audio.addEventListener("loadedmetadata", syncPosition);
    void playIfAllowed();

    return () => {
      audio.removeEventListener("loadedmetadata", syncPosition);
    };
  }, [musicState, soundEnabled]);

  const enableSound = React.useCallback(async () => {
    const audio = audioRef.current;

    setSoundEnabled(true);

    if (!audio || musicState.status !== "playing") {
      setPlaybackBlocked(false);
      return;
    }

    try {
      await audio.play();
      setPlaybackBlocked(false);
    } catch {
      setPlaybackBlocked(true);
    }
  }, [musicState.status]);

  return {
    audioRef,
    volume,
    setVolume,
    muted,
    setMuted,
    soundEnabled,
    playbackBlocked,
    enableSound,
  };
}

function buildMusicFileUrl(trackId: string) {
  return `/api/music-tracks/${encodeURIComponent(trackId)}/file`;
}
