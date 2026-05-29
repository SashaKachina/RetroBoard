"use client";

import * as React from "react";
import { Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchMusicTracks,
  renameMusicTrack,
  uploadMusicTrack,
} from "@/features/music/actions/music-api";
import {
  musicTrackTitleSchema,
  validateMusicUploadFile,
} from "@/features/music/model/schemas";
import type { MusicTrack } from "@/features/music/model/types";
import { normalizeError } from "@/shared/lib/errors";

export function AdminMusicSettings() {
  const [tracks, setTracks] = React.useState<MusicTrack[]>([]);
  const [titles, setTitles] = React.useState<Record<string, string>>({});
  const [newTitle, setNewTitle] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [busyTrackId, setBusyTrackId] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);

  const loadTracks = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const nextTracks = await fetchMusicTracks();
      setTracks(nextTracks);
      setTitles(
        Object.fromEntries(nextTracks.map((track) => [track.id, track.title])),
      );
    } catch (error) {
      const normalized = normalizeError(error, "music");
      toast.error("Не удалось загрузить музыкальные темы", {
        description: normalized.safeMessage,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadTracks();
  }, [loadTracks]);

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedTitle = musicTrackTitleSchema.safeParse(newTitle);

    if (!parsedTitle.success || !file || !validateMusicUploadFile(file)) {
      toast.error("Проверьте название и mp3 файл", {
        description: "Нужен mp3 до 50MB с типом audio/mpeg.",
      });
      return;
    }

    setIsUploading(true);
    try {
      const track = await uploadMusicTrack({
        title: parsedTitle.data,
        file,
      });
      setTracks((current) => [...current, track].sort(compareMusicTracks));
      setTitles((current) => ({
        ...current,
        [track.id]: track.title,
      }));
      setNewTitle("");
      setFile(null);
      event.currentTarget.reset();
      toast.success("Музыкальная тема загружена");
    } catch (error) {
      const normalized = normalizeError(error, "music");
      toast.error("Не удалось загрузить mp3", {
        description: normalized.safeMessage,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRename = async (track: MusicTrack) => {
    const parsedTitle = musicTrackTitleSchema.safeParse(titles[track.id] ?? "");

    if (!parsedTitle.success) {
      toast.error("Название должно быть от 1 до 80 символов");
      return;
    }

    setBusyTrackId(track.id);
    try {
      const updated = await renameMusicTrack({
        trackId: track.id,
        title: parsedTitle.data,
      });
      setTracks((current) =>
        current
          .map((item) => (item.id === updated.id ? updated : item))
          .sort(compareMusicTracks),
      );
      setTitles((current) => ({
        ...current,
        [updated.id]: updated.title,
      }));
      toast.success("Название темы сохранено");
    } catch (error) {
      const normalized = normalizeError(error, "music");
      toast.error("Не удалось сохранить название", {
        description: normalized.safeMessage,
      });
    } finally {
      setBusyTrackId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form className="grid gap-3" onSubmit={handleUpload}>
        <div className="grid gap-2">
          <Label htmlFor="new-music-title">Название музыкальной темы</Label>
          <Input
            id="new-music-title"
            value={newTitle}
            maxLength={80}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="Например, Focus flow"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="new-music-file">MP3 файл</Label>
          <Input
            id="new-music-file"
            type="file"
            accept="audio/mpeg,.mp3"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </div>
        <Button type="submit" disabled={isUploading}>
          <Upload className="size-4" />
          {isUploading ? "Загрузка..." : "Загрузить тему"}
        </Button>
      </form>

      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-normal">
            Загруженные темы
          </h2>
          <p className="text-sm text-muted-foreground">
            Эти названия будут доступны фасилитатору на доске ретро.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Загрузка...</p>
        ) : tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Пока нет музыкальных тем.
          </p>
        ) : (
          <div className="grid gap-3">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="grid gap-2 rounded-md border bg-background p-3 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div className="grid gap-1">
                  <Label htmlFor={`music-title-${track.id}`}>Название</Label>
                  <Input
                    id={`music-title-${track.id}`}
                    value={titles[track.id] ?? track.title}
                    maxLength={80}
                    onChange={(event) =>
                      setTitles((current) => ({
                        ...current,
                        [track.id]: event.target.value,
                      }))
                    }
                  />
                  <span className="text-xs text-muted-foreground">
                    MP3 · {formatFileSize(track.sizeBytes)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="self-end"
                  onClick={() => void handleRename(track)}
                  disabled={busyTrackId === track.id}
                >
                  <Save className="size-4" />
                  Сохранить
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function compareMusicTracks(left: MusicTrack, right: MusicTrack) {
  return (
    left.title.localeCompare(right.title, "ru") ||
    left.createdAt.localeCompare(right.createdAt)
  );
}

function formatFileSize(sizeBytes: number) {
  const sizeMb = sizeBytes / (1024 * 1024);

  if (sizeMb >= 1) {
    return `${sizeMb.toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}
