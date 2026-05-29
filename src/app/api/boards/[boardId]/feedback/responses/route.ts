import { feedbackResponseSchema } from "@/features/board/model/schemas";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { getBoardId, type BoardRouteContext } from "@/shared/lib/route-context";

export const runtime = "nodejs";

export async function POST(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const body = feedbackResponseSchema.parse(
      await request.json().catch(() => ({})),
    );
    const aggregate = getRetroRepository().createFeedbackResponse({
      boardId,
      formId: body.formId,
      response: body.response,
    });

    return ok(aggregate, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
