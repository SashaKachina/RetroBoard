import { musicActionSchema } from "@/features/music/model/schemas";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { getBoardId, type BoardRouteContext } from "@/shared/lib/route-context";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const body = musicActionSchema.parse(
      await request.json().catch(() => ({})),
    );

    return ok(getRetroRepository().updateMusicByAction({ boardId, ...body }));
  } catch (error) {
    return fail(error);
  }
}
