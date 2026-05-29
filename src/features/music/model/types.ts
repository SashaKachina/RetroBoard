export type MusicTrack = {
  id: string;
  title: string;
  fileName: string;
  mimeType: "audio/mpeg";
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
};

export type MusicPlaybackState =
  | {
      status: "stopped";
    }
  | {
      status: "playing";
      trackId: string;
      startedAt: string;
    };

export const DEFAULT_MUSIC_PLAYBACK_STATE: MusicPlaybackState = {
  status: "stopped",
};
