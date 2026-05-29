import { exportResultSchema } from "@/features/board/model/schemas";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { getBoardId, type BoardRouteContext } from "@/shared/lib/route-context";

export const runtime = "nodejs";

export async function POST(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const body = exportResultSchema.parse(
      await request.json().catch(() => ({})),
    );

    getRetroRepository().recordExport({
      boardId,
      ...body,
    });

    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
