import { z } from "zod";

const MAX_MUSIC_FILE_BYTES = 50 * 1024 * 1024;
const MUSIC_MIME_TYPE = "audio/mpeg";

export const musicTrackTitleSchema = z.string().trim().min(1).max(80);

export const updateMusicTrackSchema = z.strictObject({
  title: musicTrackTitleSchema,
});

export const musicActionSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("play"),
    trackId: z.string().min(1),
  }),
  z.strictObject({
    action: z.literal("stop"),
  }),
]);

export type MusicActionInput = z.infer<typeof musicActionSchema>;

export function validateMusicUploadFile(file: File) {
  const hasMp3Name = file.name.toLowerCase().endsWith(".mp3");

  return (
    hasMp3Name &&
    file.type === MUSIC_MIME_TYPE &&
    file.size > 0 &&
    file.size <= MAX_MUSIC_FILE_BYTES
  );
}
