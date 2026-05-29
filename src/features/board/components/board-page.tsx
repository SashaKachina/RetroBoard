"use client";

import * as React from "react";
import { toast } from "sonner";
import { PageShell } from "@/components/layout/page-shell";
import {
  BoardLoadingState,
  BoardUnavailableState,
  CompletedRetroBanner,
} from "@/features/board/components/board-page-state";
import { BoardTopBar } from "@/features/board/components/board-top-bar";
import { RetroColumn } from "@/features/board/components/retro-column";
import { TimerPanel } from "@/features/timer/components/timer-panel";
import { MusicPanel } from "@/features/music/components/music-panel";
import { ExportReport } from "@/features/export/components/export-report";
import {
  exportBoardAsPdf,
  exportBoardAsPng,
} from "@/features/export/services/export-service";
import { useBoard } from "@/features/board/hooks/use-board";
import { getCardsByColumn } from "@/features/board/model/selectors";
import {
  BOARD_COLUMNS,
  type ExportFormat,
  type ParticipantRole,
} from "@/features/board/model/types";
import { normalizeError } from "@/shared/lib/errors";
import { formatExportReady, messages } from "@/shared/messages";

type BoardPageProps = {
  boardId: string;
  role: ParticipantRole;
};

export function BoardPage({ boardId, role }: BoardPageProps) {
  const reportRef = React.useRef<HTMLDivElement>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const {
    aggregate,
    counts,
    isLoading,
    errorMessage,
    reload,
    createCard,
    updateCard,
    moveCard,
    deleteCard,
    updateTimer,
    updateMusic,
    completeRetro,
  } = useBoard(boardId, role);

  const cardsByColumn = React.useMemo(
    () => getCardsByColumn(aggregate?.cards ?? []),
    [aggregate?.cards],
  );

  const handleExport = async (format: ExportFormat) => {
    if (!aggregate) {
      return;
    }

    setBusyAction(`export-${format}`);
    try {
      if (format === "pdf") {
        await exportBoardAsPdf(aggregate);
      } else {
        await exportBoardAsPng(aggregate, reportRef.current);
      }
      toast.success(formatExportReady(format));
      await reload(true);
    } catch (error) {
      const normalized = normalizeError(error, "export");
      toast.error(messages.export.failed, {
        description: normalized.safeMessage,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleComplete = async () => {
    setBusyAction("complete");
    try {
      await completeRetro();
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error(messages.board.completeFailed, {
        description: normalized.safeMessage,
      });
    } finally {
      setBusyAction(null);
    }
  };

  if (isLoading && !aggregate) {
    return <BoardLoadingState />;
  }

  if (!aggregate) {
    return (
      <BoardUnavailableState
        errorMessage={errorMessage}
        onRetry={() => void reload()}
      />
    );
  }

  const isCompleted = aggregate.board.status === "completed";
  const isBusy = Boolean(busyAction);

  return (
    <main className="relative min-h-svh overflow-x-hidden bg-background">
      <BoardTopBar
        aggregate={aggregate}
        counts={counts}
        isBusy={isBusy}
        onComplete={handleComplete}
        onExport={handleExport}
      />

      <PageShell size="board" className="grid gap-6 py-6 sm:py-8">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,440px)]">
          <TimerPanel
            timerState={aggregate.board.timerState}
            disabled={isBusy || isCompleted}
            onTimerAction={updateTimer}
          />
          <MusicPanel
            role={role}
            tracks={aggregate.musicTracks}
            musicState={aggregate.board.musicState}
            disabled={isBusy || isCompleted}
            onMusicAction={updateMusic}
          />
        </div>

        {isCompleted ? <CompletedRetroBanner /> : null}

        <div className="grid gap-4 xl:grid-cols-3">
          {BOARD_COLUMNS.map((column) => (
            <RetroColumn
              key={column}
              column={column}
              cards={cardsByColumn[column]}
              disabled={isBusy || isCompleted}
              onCreate={createCard}
              onUpdate={updateCard}
              onDelete={deleteCard}
              onMove={moveCard}
            />
          ))}
        </div>
      </PageShell>

      <div
        className="pointer-events-none fixed -left-[10000px] top-0 opacity-0"
        aria-hidden
      >
        <div ref={reportRef}>
          <ExportReport aggregate={aggregate} />
        </div>
      </div>
    </main>
  );
}
