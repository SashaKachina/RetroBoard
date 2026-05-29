"use client";

import * as React from "react";
import { useBoardMutations } from "@/features/board/hooks/use-board-mutations";
import { useBoardQuery } from "@/features/board/hooks/use-board-query";
import { useTimerCompletionEvent } from "@/features/board/hooks/use-timer-completion-event";
import { getCardCounts } from "@/features/board/model/selectors";
import type { ParticipantRole } from "@/features/board/model/types";

export function useBoard(boardId: string, role: ParticipantRole) {
  const { aggregate, setAggregate, isLoading, errorMessage, reload } =
    useBoardQuery(boardId, role);
  const resetTimerCompletionCapture = useTimerCompletionEvent(
    boardId,
    aggregate?.board.timerState,
  );
  const mutations = useBoardMutations({
    boardId,
    aggregate,
    setAggregate,
    onTimerReset: resetTimerCompletionCapture,
  });

  const counts = React.useMemo(
    () => getCardCounts(aggregate?.cards ?? []),
    [aggregate?.cards],
  );

  return {
    aggregate,
    counts,
    isLoading,
    errorMessage,
    reload,
    ...mutations,
  };
}
