"use client";

import type { MusicTrack } from "@/features/music/model/types";
import { apiRequest } from "@/shared/lib/api";

export async function fetchMusicTracks() {
  return apiRequest<MusicTrack[]>("/api/admin/music-tracks", {
    cache: "no-store",
  });
}

export async function uploadMusicTrack(input: { title: string; file: File }) {
  const formData = new FormData();

  formData.set("title", input.title);
  formData.set("file", input.file);

  return apiRequest<MusicTrack>("/api/admin/music-tracks", {
    method: "POST",
    body: formData,
  });
}

export async function renameMusicTrack(input: {
  trackId: string;
  title: string;
}) {
  return apiRequest<MusicTrack>(`/api/admin/music-tracks/${input.trackId}`, {
    method: "PATCH",
    body: JSON.stringify({
      title: input.title,
    }),
  });
}
