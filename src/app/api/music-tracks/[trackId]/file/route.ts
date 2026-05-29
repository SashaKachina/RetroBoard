import { createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import { getMusicFilePath } from "@/features/music/server/file-storage";
import { getRetroRepository } from "@/features/storage/repository";
import { fail } from "@/shared/lib/api-response";
import { AppError } from "@/shared/lib/errors";
import { messages } from "@/shared/messages";

type MusicTrackRouteContext = {
  params: Promise<{
    trackId: string;
  }>;
};

type ByteRange = {
  start: number;
  end: number;
};

export const runtime = "nodejs";

export async function GET(request: Request, context: MusicTrackRouteContext) {
  try {
    const { trackId } = await context.params;
    const track = getRetroRepository().getMusicTrack(trackId);

    if (!track) {
      throw new AppError(messages.errors.musicTrackNotFound, 404, "music");
    }

    const filePath = getMusicFilePath(track.fileName);
    const size = readMusicFileSize(filePath);
    const range = parseRangeHeader(request.headers.get("range"), size);

    if (range === "invalid") {
      return new Response(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${size}`,
          "Accept-Ranges": "bytes",
        },
      });
    }

    const headers = new Headers({
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
      "Content-Type": track.mimeType,
    });

    if (range) {
      headers.set("Content-Length", String(range.end - range.start + 1));
      headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);

      return new Response(createWebStream(filePath, range), {
        status: 206,
        headers,
      });
    }

    headers.set("Content-Length", String(size));

    return new Response(createWebStream(filePath), {
      headers,
    });
  } catch (error) {
    return fail(error);
  }
}

function createWebStream(filePath: string, range?: ByteRange) {
  return Readable.toWeb(createReadStream(filePath, range)) as ReadableStream;
}

function readMusicFileSize(filePath: string) {
  try {
    return statSync(filePath).size;
  } catch {
    throw new AppError(messages.errors.musicFileNotFound, 404, "music");
  }
}

function parseRangeHeader(value: string | null, size: number) {
  if (!value) {
    return null;
  }

  const match = /^bytes=(\d*)-(\d*)$/u.exec(value);

  if (!match) {
    return "invalid" as const;
  }

  const [, rawStart, rawEnd] = match;
  const suffixLength = rawStart ? null : Number(rawEnd);
  const start =
    suffixLength === null ? Number(rawStart) : Math.max(size - suffixLength, 0);
  const end = rawEnd ? Number(rawEnd) : size - 1;

  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    start < 0 ||
    end < start ||
    start >= size
  ) {
    return "invalid" as const;
  }

  return {
    start,
    end: Math.min(end, size - 1),
  } satisfies ByteRange;
}
