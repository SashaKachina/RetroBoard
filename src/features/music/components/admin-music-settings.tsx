"use client";

import * as React from "react";
import { Music2, Save, Upload } from "lucide-react";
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
import { messages } from "@/shared/messages";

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
      toast.error(messages.music.admin.loadFailed, {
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
      toast.error(messages.music.admin.uploadInvalid, {
        description: messages.music.admin.uploadInvalidDescription,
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
      toast.success(messages.music.admin.uploadSuccess);
    } catch (error) {
      const normalized = normalizeError(error, "music");
      toast.error(messages.music.admin.uploadFailed, {
        description: normalized.safeMessage,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRename = async (track: MusicTrack) => {
    const parsedTitle = musicTrackTitleSchema.safeParse(titles[track.id] ?? "");

    if (!parsedTitle.success) {
      toast.error(messages.music.admin.titleLengthError);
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
      toast.success(messages.music.admin.renameSuccess);
    } catch (error) {
      const normalized = normalizeError(error, "music");
      toast.error(messages.music.admin.renameFailed, {
        description: normalized.safeMessage,
      });
    } finally {
      setBusyTrackId(null);
    }
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight">
            {messages.music.admin.uploadSectionTitle}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {messages.music.admin.uploadSectionHint}
          </p>
        </div>
        <form className="grid gap-3 sm:grid-cols-2 sm:gap-4" onSubmit={handleUpload}>
          <div className="grid gap-2">
            <Label htmlFor="new-music-title">
              {messages.music.admin.titleLabel}
            </Label>
            <Input
              id="new-music-title"
              value={newTitle}
              maxLength={80}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder={messages.music.admin.titlePlaceholder}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-music-file">
              {messages.music.admin.fileLabel}
            </Label>
            <Input
              id="new-music-file"
              type="file"
              accept="audio/mpeg,.mp3"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="min-w-0 pt-2.5 file:mr-3 file:max-w-[55%] file:truncate file:rounded-full file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground/80"
            />
          </div>
          <Button
            type="submit"
            disabled={isUploading}
            className="sm:col-span-2 sm:justify-self-start"
          >
            <Upload className="size-4" />
            {isUploading
              ? messages.music.admin.uploading
              : messages.music.admin.upload}
          </Button>
        </form>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight">
            {messages.music.admin.listSectionTitle}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {messages.music.admin.listSectionHint}
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">
            {messages.music.admin.loading}
          </p>
        ) : tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 bg-muted/20 px-4 py-10 text-center">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Music2 className="size-5" />
            </span>
            <p className="text-sm font-medium tracking-tight">
              {messages.music.admin.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {messages.music.admin.emptyHint}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-card">
            {tracks.map((track) => (
              <li
                key={track.id}
                className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-4"
              >
                <div className="grid gap-2">
                  <Label htmlFor={`music-title-${track.id}`}>
                    {messages.music.admin.itemTitleLabel}
                  </Label>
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
                  onClick={() => void handleRename(track)}
                  disabled={busyTrackId === track.id}
                  className="self-end"
                >
                  <Save className="size-4" />
                  {messages.common.save}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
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
