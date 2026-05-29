"use client";

import * as React from "react";
import { updateMusic as updateMusicRequest } from "@/features/board/actions/board-api";
import { captureBoardError } from "@/features/board/lib/capture-board-error";
import type { BoardAggregate } from "@/features/board/model/types";
import type { MusicActionInput } from "@/features/music/model/schemas";

type UseMusicMutationInput = {
  boardId: string;
  setAggregate: React.Dispatch<React.SetStateAction<BoardAggregate | null>>;
};

export function useMusicMutation({
  boardId,
  setAggregate,
}: UseMusicMutationInput) {
  return React.useCallback(
    async (action: MusicActionInput) => {
      try {
        const nextAggregate = await updateMusicRequest({
          boardId,
          ...action,
        });
        setAggregate(nextAggregate);
      } catch (error) {
        captureBoardError(error, boardId, "music");
        throw error;
      }
    },
    [boardId, setAggregate],
  );
}
