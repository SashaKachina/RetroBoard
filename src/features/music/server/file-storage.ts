import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { AppError } from "@/shared/lib/errors";

const DEFAULT_MUSIC_DIRECTORY = join(process.cwd(), "data", "music");

function getMusicStorageDirectory() {
  return process.env.RETRO_BOARD_MUSIC_DIR ?? DEFAULT_MUSIC_DIRECTORY;
}

export function getMusicFilePath(fileName: string) {
  if (basename(fileName) !== fileName || !fileName.endsWith(".mp3")) {
    throw new AppError("Music file path is invalid.", 400, "music");
  }

  return join(getMusicStorageDirectory(), fileName);
}

export async function writeMusicFile(fileName: string, bytes: Buffer) {
  await mkdir(getMusicStorageDirectory(), { recursive: true });
  await writeFile(getMusicFilePath(fileName), bytes, { flag: "wx" });
}

export async function removeMusicFile(fileName: string) {
  await rm(getMusicFilePath(fileName), { force: true });
}
