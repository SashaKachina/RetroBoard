"use client";

import * as React from "react";
import { useCardMutations } from "@/features/board/hooks/use-card-mutations";
import { useCompleteRetroMutation } from "@/features/board/hooks/use-complete-retro-mutation";
import { useFeedbackFormMutation } from "@/features/board/hooks/use-feedback-form-mutation";
import { useMusicMutation } from "@/features/board/hooks/use-music-mutation";
import { useTimerMutation } from "@/features/board/hooks/use-timer-mutation";
import type { BoardAggregate } from "@/features/board/model/types";

type UseBoardMutationsInput = {
  boardId: string;
  aggregate: BoardAggregate | null;
  setAggregate: React.Dispatch<React.SetStateAction<BoardAggregate | null>>;
  onTimerReset: () => void;
};

export function useBoardMutations({
  boardId,
  aggregate,
  setAggregate,
  onTimerReset,
}: UseBoardMutationsInput) {
  const cardMutations = useCardMutations({
    boardId,
    aggregate,
    setAggregate,
  });
  const updateTimer = useTimerMutation({
    boardId,
    aggregate,
    setAggregate,
    onTimerReset,
  });
  const ensureFeedbackForm = useFeedbackFormMutation({
    boardId,
    aggregate,
    setAggregate,
  });
  const updateMusic = useMusicMutation({
    boardId,
    setAggregate,
  });
  const completeRetro = useCompleteRetroMutation({
    boardId,
    setAggregate,
  });

  return {
    ...cardMutations,
    updateTimer,
    updateMusic,
    ensureFeedbackForm,
    completeRetro,
  };
}
