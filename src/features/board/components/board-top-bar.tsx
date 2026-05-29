"use client";

import { Copy, FormInput } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BoardExportMenu } from "@/features/board/components/board-export-menu";
import { CompleteRetroButton } from "@/features/board/components/complete-retro-button";
import type {
  BoardAggregate,
  ExportFormat,
} from "@/features/board/model/types";
import type { CardCounts } from "@/features/board/model/selectors";
import { formatDate } from "@/shared/lib/utils";

type BoardTopBarProps = {
  aggregate: BoardAggregate;
  counts: CardCounts;
  isBusy?: boolean;
  onFeedback: () => Promise<void>;
  onComplete: () => Promise<void>;
  onExport: (format: ExportFormat) => Promise<void>;
};

export function BoardTopBar({
  aggregate,
  counts,
  isBusy,
  onFeedback,
  onComplete,
  onExport,
}: BoardTopBarProps) {
  const board = aggregate.board;
  const isCompleted = board.status === "completed";

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/board/${board.id}?role=participant${window.location.hash}`;
    await navigator.clipboard.writeText(url);
    toast.success("Ссылка скопирована");
  };

  return (
    <header className="sticky top-0 z-30 border-b bg-background/92 backdrop-blur">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-semibold tracking-normal">
              {board.title}
            </h1>
            <Badge
              variant={board.status === "completed" ? "success" : "secondary"}
              data-testid="board-status"
            >
              {board.status === "completed" ? "Completed" : "Active"}
            </Badge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{formatDate(board.date)}</span>
            <span>·</span>
            <span>{counts.total} cards</span>
            <span>·</span>
            <span>{aggregate.participantsCount} participants</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
          >
            <Copy className="size-4" />
            Link
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onFeedback}
            disabled={isBusy || isCompleted}
          >
            <FormInput className="size-4" />
            Feedback
          </Button>
          <BoardExportMenu isBusy={isBusy} onExport={onExport} />
          <CompleteRetroButton
            status={board.status}
            isBusy={isBusy}
            onComplete={onComplete}
          />
          <Separator orientation="vertical" className="hidden h-8 sm:block" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
