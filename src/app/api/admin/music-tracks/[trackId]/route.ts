import { type NextRequest } from "next/server";
import { readAdminSessionFromRequest } from "@/features/admin/server/auth-flow";
import { updateMusicTrackSchema } from "@/features/music/model/schemas";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { AppError } from "@/shared/lib/errors";

type MusicTrackRouteContext = {
  params: Promise<{
    trackId: string;
  }>;
};

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  context: MusicTrackRouteContext,
) {
  try {
    requireAdminSession(request);
    const { trackId } = await context.params;
    const body = updateMusicTrackSchema.parse(
      await request.json().catch(() => ({})),
    );

    return ok(
      getRetroRepository().updateMusicTrackTitle({
        trackId,
        title: body.title,
      }),
    );
  } catch (error) {
    return fail(error);
  }
}

function requireAdminSession(request: NextRequest) {
  if (!readAdminSessionFromRequest(request)) {
    throw new AppError("Admin access is required.", 401, "admin");
  }
}
