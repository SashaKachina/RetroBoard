import { NextResponse, type NextRequest } from "next/server";
import {
  boardRoleSchema,
  boardStatusSchema,
} from "@/features/board/model/schemas";
import {
  attachParticipantCookie,
  getOrCreateParticipantId,
} from "@/features/board/server/participant-cookie";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";
import { getBoardId, type BoardRouteContext } from "@/shared/lib/route-context";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    const role =
      boardRoleSchema.safeParse(request.nextUrl.searchParams.get("role"))
        .data ?? "unknown";
    const participantId = await getOrCreateParticipantId();
    const aggregate = getRetroRepository().upsertParticipant({
      boardId,
      participantId,
      role,
    });
    const response = NextResponse.json(aggregate);

    attachParticipantCookie(response, participantId);

    return response;
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: BoardRouteContext) {
  try {
    const boardId = await getBoardId(context);
    boardStatusSchema.parse(await request.json().catch(() => ({})));
    const aggregate = getRetroRepository().completeBoard(boardId);

    return ok(aggregate);
  } catch (error) {
    return fail(error);
  }
}
