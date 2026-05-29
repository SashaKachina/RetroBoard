export type BoardRouteContext = {
  params: Promise<{
    boardId: string;
  }>;
};

export async function getBoardId(context: BoardRouteContext) {
  const { boardId } = await context.params;
  return boardId;
}
