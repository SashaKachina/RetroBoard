"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/layout/app-header";
import { BrandMark } from "@/components/layout/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BoardExportMenu } from "@/features/board/components/board-export-menu";
import { CompleteRetroButton } from "@/features/board/components/complete-retro-button";
import type {
  BoardAggregate,
  ExportFormat,
} from "@/features/board/model/types";
import type { CardCounts } from "@/features/board/model/selectors";
import { formatDate } from "@/shared/lib/utils";
import {
  formatCardsCount,
  formatParticipantsCount,
  messages,
} from "@/shared/messages";

type BoardTopBarProps = {
  aggregate: BoardAggregate;
  counts: CardCounts;
  isBusy?: boolean;
  onComplete: () => Promise<void>;
  onExport: (format: ExportFormat) => Promise<void>;
};

export function BoardTopBar({
  aggregate,
  counts,
  isBusy,
  onComplete,
  onExport,
}: BoardTopBarProps) {
  const board = aggregate.board;
  const isCompleted = board.status === "completed";

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/board/${board.id}?role=participant${window.location.hash}`;
    await navigator.clipboard.writeText(url);
    toast.success(messages.board.copyLinkSuccess);
  };

  return (
    <AppHeader
      size="board"
      sticky
      contentClassName="flex-col items-stretch gap-3 py-4 md:flex-row md:items-center md:py-3.5"
      actions={
        <>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleCopyLink}
          >
            <Copy className="size-4" />
            {messages.board.copyLink}
          </Button>
          <BoardExportMenu isBusy={isBusy} onExport={onExport} />
          <CompleteRetroButton
            status={board.status}
            isBusy={isBusy}
            onComplete={onComplete}
          />
          <span className="ml-1 hidden h-7 w-px bg-border/70 sm:block" />
          <ThemeToggle />
        </>
      }
    >
      <div className="flex min-w-0 items-center gap-4">
        <BrandMark size="sm" />
        <span className="hidden h-6 w-px bg-border/60 lg:block" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h1
              className="min-w-0 flex-1 truncate text-[17px] font-semibold tracking-tight text-foreground"
              title={board.title}
            >
              {board.title}
            </h1>
            <Badge
              variant={isCompleted ? "success" : "default"}
              data-testid="board-status"
              className="shrink-0"
            >
              {isCompleted
                ? messages.board.statusCompleted
                : messages.board.statusActive}
            </Badge>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span>{formatDate(board.date)}</span>
            <span aria-hidden>·</span>
            <span>{formatCardsCount(counts.total)}</span>
            <span aria-hidden>·</span>
            <span>{formatParticipantsCount(aggregate.participantsCount)}</span>
          </div>
        </div>
      </div>
    </AppHeader>
  );
}
