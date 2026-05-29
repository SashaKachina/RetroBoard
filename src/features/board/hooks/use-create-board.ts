"use client";

import * as React from "react";
import { toast } from "sonner";
import { createBoard } from "@/features/board/actions/board-api";
import { buildBoardKeyHash } from "@/features/board/lib/e2ee";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import { normalizeError } from "@/shared/lib/errors";
import { messages } from "@/shared/messages";

export function useCreateBoard(defaultTitle: string = messages.board.defaultTitle) {
  const [title, setTitle] = React.useState<string>(defaultTitle);
  const [isCreating, setIsCreating] = React.useState(false);

  const createRetroBoard = React.useCallback(async () => {
    setIsCreating(true);

    try {
      const { aggregate, key } = await createBoard({
        title,
        date: new Date().toISOString(),
      });

      safeCapture(AnalyticsEvent.RetroBoardCreated, {
        board_id: aggregate.board.id,
        template_type: "qa_retro_default",
        created_from: "web",
      });

      window.location.assign(
        `/board/${aggregate.board.id}?role=facilitator${buildBoardKeyHash(key)}`,
      );
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error(messages.board.createFailed, {
        description: normalized.safeMessage,
      });
      safeCapture(AnalyticsEvent.FrontendError, {
        area: "board",
        error_type: normalized.errorType,
        error_message_safe: normalized.safeMessage,
        route: "/",
      });
    } finally {
      setIsCreating(false);
    }
  }, [title]);

  return {
    title,
    setTitle,
    isCreating,
    createRetroBoard,
  };
}
