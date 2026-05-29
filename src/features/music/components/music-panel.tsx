"use client";

import * as React from "react";
import { Music2, Play, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import type { ParticipantRole } from "@/features/board/model/types";
import type { MusicActionInput } from "@/features/music/model/schemas";
import type {
  MusicPlaybackState,
  MusicTrack,
} from "@/features/music/model/types";
import { useMusicPlayer } from "@/features/music/hooks/use-music-player";
import { normalizeError } from "@/shared/lib/errors";
import { messages } from "@/shared/messages";

type MusicPanelProps = {
  role: ParticipantRole;
  tracks: MusicTrack[];
  musicState: MusicPlaybackState;
  disabled?: boolean;
  onMusicAction: (action: MusicActionInput) => Promise<void>;
};

export function MusicPanel({
  role,
  tracks,
  musicState,
  disabled,
  onMusicAction,
}: MusicPanelProps) {
  const activeTrack =
    musicState.status === "playing"
      ? tracks.find((track) => track.id === musicState.trackId)
      : undefined;
  const [selectedTrackId, setSelectedTrackId] = React.useState(
    activeTrack?.id ?? tracks[0]?.id ?? "",
  );
  const [isBusy, setIsBusy] = React.useState(false);
  const {
    audioRef,
    volume,
    setVolume,
    muted,
    setMuted,
    soundEnabled,
    playbackBlocked,
    enableSound,
  } = useMusicPlayer(musicState);
  const isFacilitator = role === "facilitator";
  const canPlay = isFacilitator && selectedTrackId && !disabled && !isBusy;
  const canStop =
    isFacilitator && musicState.status === "playing" && !disabled && !isBusy;
  const isPlaying = musicState.status === "playing";

  React.useEffect(() => {
    if (activeTrack) {
      setSelectedTrackId(activeTrack.id);
      return;
    }

    if (!selectedTrackId && tracks[0]) {
      setSelectedTrackId(tracks[0].id);
    }
  }, [activeTrack, selectedTrackId, tracks]);

  const handleAction = async (action: MusicActionInput) => {
    setIsBusy(true);
    try {
      await onMusicAction(action);
    } catch (error) {
      const normalized = normalizeError(error, "music");
      toast.error(messages.music.panel.updateFailed, {
        description: normalized.safeMessage,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const trackTitle =
    activeTrack?.title ??
    (musicState.status === "playing"
      ? messages.music.panel.missingTrack
      : null);

  return (
    <section
      className="rounded-3xl border border-border/60 bg-card/85 p-5 shadow-soft backdrop-blur sm:p-6"
      data-testid="music-panel"
    >
      <audio ref={audioRef} aria-hidden="true" className="hidden" />

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={
              isPlaying
                ? "inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary"
                : "inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
            }
          >
            <Music2 className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {messages.music.panel.eyebrow}
            </p>
            <p
              className="truncate text-[15px] font-semibold tracking-tight"
              data-testid="music-title"
              title={trackTitle ?? undefined}
            >
              {trackTitle ?? messages.music.panel.idleTitle}
            </p>
          </div>
        </div>

        {isPlaying && (!soundEnabled || playbackBlocked) ? (
          <Button
            type="button"
            size="sm"
            variant="default"
            onClick={() => void enableSound()}
            data-testid="music-enable-sound"
          >
            <Volume2 className="size-4" />
            {messages.music.panel.enableSound}
          </Button>
        ) : null}
      </div>

      {isFacilitator ? (
        <div className="mt-4 grid gap-2">
          <Label
            htmlFor="music-track-select"
            className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
          >
            {messages.music.panel.sessionThemeLabel}
          </Label>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <Select
              value={selectedTrackId}
              onValueChange={setSelectedTrackId}
              disabled={disabled || isBusy || tracks.length === 0}
            >
              <SelectTrigger
                id="music-track-select"
                data-testid="music-track-select"
              >
                <SelectValue
                  placeholder={messages.music.panel.trackSelectPlaceholder}
                />
              </SelectTrigger>
              <SelectContent>
                {tracks.map((track) => (
                  <SelectItem key={track.id} value={track.id}>
                    {track.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                void handleAction({
                  action: "play",
                  trackId: selectedTrackId,
                })
              }
              disabled={!canPlay}
              data-testid="music-play"
            >
              <Play className="size-4" />
              {messages.music.panel.play}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleAction({ action: "stop" })}
              disabled={!canStop}
              data-testid="music-stop"
            >
              <Square className="size-4" />
              {messages.music.panel.stop}
            </Button>
          </div>
        </div>
      ) : null}

      {isPlaying ? (
        <div className="mt-4 grid gap-2">
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span className="tracking-tight">{messages.music.panel.volume}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 rounded-full px-3 text-xs"
              onClick={() => setMuted(!muted)}
              aria-pressed={muted}
              data-testid="music-mute"
            >
              {muted ? (
                <VolumeX className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
              {muted ? messages.music.panel.unmute : messages.music.panel.mute}
            </Button>
          </div>
          <Slider
            value={[volume]}
            min={0}
            max={100}
            step={1}
            onValueChange={(value) => setVolume(value[0] ?? volume)}
            aria-label={messages.music.panel.volumeAriaLabel}
            data-testid="music-volume"
          />
        </div>
      ) : tracks.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {messages.music.panel.emptyHint}
        </p>
      ) : null}
    </section>
  );
}
