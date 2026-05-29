"use client";

import * as React from "react";
import { toast } from "sonner";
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
import { useOpenFeedbackForm } from "@/features/feedback/hooks/use-open-feedback-form";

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
    ensureFeedbackForm,
    completeRetro,
  } = useBoard(boardId, role);
  const openFeedbackForm = useOpenFeedbackForm(boardId, ensureFeedbackForm);

  const cardsByColumn = React.useMemo(
    () => getCardsByColumn(aggregate?.cards ?? []),
    [aggregate?.cards],
  );

  const handleFeedback = async () => {
    setBusyAction("feedback");
    try {
      await openFeedbackForm();
    } catch (error) {
      const normalized = normalizeError(error, "feedback_form");
      toast.error("Не удалось открыть форму", {
        description: normalized.safeMessage,
      });
    } finally {
      setBusyAction(null);
    }
  };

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
      toast.success(`Экспорт ${format.toUpperCase()} готов`);
      await reload(true);
    } catch (error) {
      const normalized = normalizeError(error, "export");
      toast.error("Экспорт не удался", {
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
      toast.error("Не удалось завершить ретро", {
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
    <main className="min-h-svh bg-background">
      <BoardTopBar
        aggregate={aggregate}
        counts={counts}
        isBusy={isBusy}
        onFeedback={handleFeedback}
        onComplete={handleComplete}
        onExport={handleExport}
      />

      <div className="mx-auto grid max-w-[1500px] gap-5 px-5 py-5">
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
      </div>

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
