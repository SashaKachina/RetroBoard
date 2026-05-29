import { BoardPage } from "@/features/board/components/board-page";
import type { ParticipantRole } from "@/features/board/model/types";

type PageProps = {
  params: Promise<{
    boardId: string;
  }>;
  searchParams: Promise<{
    role?: ParticipantRole;
  }>;
};

export default async function RetroBoardRoute({
  params,
  searchParams,
}: PageProps) {
  const { boardId } = await params;
  const { role } = await searchParams;
  const safeRole: ParticipantRole =
    role === "facilitator" || role === "participant" || role === "unknown"
      ? role
      : "unknown";

  return <BoardPage boardId={boardId} role={safeRole} />;
}
