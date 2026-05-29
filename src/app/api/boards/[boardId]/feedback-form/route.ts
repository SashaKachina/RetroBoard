import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { getBoardId, type BoardRouteContext } from "@/shared/lib/route-context";

export const runtime = "nodejs";

export async function POST(_request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    return ok(getRetroRepository().upsertFeedbackForm(boardId), {
      status: 201,
    });
  } catch (error) {
    return fail(error);
  }
}
