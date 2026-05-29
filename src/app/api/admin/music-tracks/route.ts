import { type NextRequest } from "next/server";
import { readAdminSessionFromRequest } from "@/features/admin/server/auth-flow";
import {
  musicTrackTitleSchema,
  validateMusicUploadFile,
} from "@/features/music/model/schemas";
import {
  removeMusicFile,
  writeMusicFile,
} from "@/features/music/server/file-storage";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { AppError } from "@/shared/lib/errors";
import { generateId } from "@/shared/lib/utils";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    requireAdminSession(request);

    return ok(getRetroRepository().listMusicTracks());
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  let fileName: string | null = null;

  try {
    requireAdminSession(request);
    const formData = await request.formData();
    const title = musicTrackTitleSchema.parse(formData.get("title"));
    const file = formData.get("file");

    if (!(file instanceof File) || !validateMusicUploadFile(file)) {
      throw new AppError(
        "Upload an MP3 file up to 50MB with audio/mpeg type.",
        400,
        "music",
      );
    }

    fileName = `${generateId("musicfile")}.mp3`;
    try {
      await writeMusicFile(fileName, Buffer.from(await file.arrayBuffer()));
    } catch {
      throw new AppError("Music file could not be saved.", 500, "music");
    }

    const track = getRetroRepository().createMusicTrack({
      title,
      fileName,
      mimeType: "audio/mpeg",
      sizeBytes: file.size,
    });

    return ok(track, { status: 201 });
  } catch (error) {
    if (fileName) {
      try {
        await removeMusicFile(fileName);
      } catch {
        // Preserve the original upload or storage error.
      }
    }

    return fail(error);
  }
}

function requireAdminSession(request: NextRequest) {
  if (!readAdminSessionFromRequest(request)) {
    throw new AppError("Admin access is required.", 401, "admin");
  }
}
