"use client";

import * as React from "react";
import { Music2, Play, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
      toast.error("Не удалось обновить музыку", {
        description: normalized.safeMessage,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const trackTitle =
    activeTrack?.title ??
    (musicState.status === "playing" ? "Музыкальная тема недоступна" : null);

  return (
    <Card data-testid="music-panel">
      <CardContent className="grid gap-3 p-3">
        <audio ref={audioRef} aria-hidden="true" className="hidden" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-xs uppercase text-muted-foreground">
              <Music2 className="size-3.5" />
              Music theme
            </div>
            <div
              className="mt-1 truncate text-base font-semibold"
              data-testid="music-title"
            >
              {trackTitle ?? "Музыка не включена"}
            </div>
          </div>

          {musicState.status === "playing" &&
          (!soundEnabled || playbackBlocked) ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void enableSound()}
              data-testid="music-enable-sound"
            >
              <Volume2 className="size-4" />
              Включить звук
            </Button>
          ) : null}
        </div>

        {isFacilitator ? (
          <div className="grid gap-2">
            <Label htmlFor="music-track-select">Тема сессии</Label>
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
                  <SelectValue placeholder="Выберите mp3" />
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
                Включить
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
                Выключить
              </Button>
            </div>
          </div>
        ) : null}

        {musicState.status === "playing" ? (
          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>Громкость</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={() => setMuted(!muted)}
                aria-pressed={muted}
                data-testid="music-mute"
              >
                {muted ? (
                  <VolumeX className="size-4" />
                ) : (
                  <Volume2 className="size-4" />
                )}
                {muted ? "Включить" : "Mute"}
              </Button>
            </div>
            <Slider
              value={[volume]}
              min={0}
              max={100}
              step={1}
              onValueChange={(value) => setVolume(value[0] ?? volume)}
              aria-label="Громкость музыки"
              data-testid="music-volume"
            />
          </div>
        ) : tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Музыкальные темы появятся здесь после загрузки в настройках.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
