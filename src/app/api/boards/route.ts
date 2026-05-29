import { createBoardSchema } from "@/features/board/model/schemas";
import { getRetroRepository } from "@/features/storage/repository";
import { fail, ok } from "@/shared/lib/api-response";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = createBoardSchema.parse(
      await request.json().catch(() => ({})),
    );
    const aggregate = getRetroRepository().createBoard(body);

    return ok(aggregate, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
