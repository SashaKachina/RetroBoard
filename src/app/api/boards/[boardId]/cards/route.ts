import {
  cardPatchSchema,
  createCardSchema,
  deleteCardSchema,
} from "@/features/board/model/schemas";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { getBoardId, type BoardRouteContext } from "@/shared/lib/route-context";

export const runtime = "nodejs";

export async function POST(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const body = createCardSchema.parse(await request.json().catch(() => ({})));
    const aggregate = getRetroRepository().createCard({
      boardId,
      ...body,
    });

    return ok(aggregate, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const body = cardPatchSchema.parse(await request.json().catch(() => ({})));

    if ("toColumn" in body) {
      const result = getRetroRepository().moveCard({
        boardId,
        cardId: body.cardId,
        toColumn: body.toColumn,
      });

      return ok(result);
    }

    const result = getRetroRepository().updateCard({
      boardId,
      cardId: body.cardId,
      text: body.text,
      authorName: body.authorName,
    });

    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const body = deleteCardSchema.parse(await request.json().catch(() => ({})));
    const result = getRetroRepository().deleteCard({
      boardId,
      cardId: body.cardId,
    });

    return ok(result);
  } catch (error) {
    return fail(error);
  }
}
