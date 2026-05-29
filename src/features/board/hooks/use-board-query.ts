"use client";

import * as React from "react";
import { fetchBoard } from "@/features/board/actions/board-api";
import { shouldApplyBoardReloadResponse } from "@/features/board/model/reload-policy";
import { buildBoardOpenedPayload } from "@/features/board/model/selectors";
import type {
  BoardAggregate,
  ParticipantRole,
} from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import { normalizeError } from "@/shared/lib/errors";

const BOARD_POLL_INTERVAL_MS = 7000;

type BoardQueryOptions = {
  fetchBoard?: typeof fetchBoard;
};

export function useBoardQuery(
  boardId: string,
  role: ParticipantRole,
  options?: BoardQueryOptions,
) {
  const [aggregate, setAggregateState] = React.useState<BoardAggregate | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const openedCapturedRef = React.useRef(false);
  const aggregateVersionRef = React.useRef(0);

  const setAggregate = React.useCallback<
    React.Dispatch<React.SetStateAction<BoardAggregate | null>>
  >((nextAggregate) => {
    aggregateVersionRef.current += 1;
    setAggregateState(nextAggregate);
  }, []);
  const fetchBoardRequest = options?.fetchBoard ?? fetchBoard;

  const reload = React.useCallback(
    async (silent = false) => {
      const requestVersion = aggregateVersionRef.current;

      try {
        if (!silent) {
          setIsLoading(true);
        }

        const nextAggregate = await fetchBoardRequest(boardId, role);
        const shouldApplyResponse = shouldApplyBoardReloadResponse({
          silent,
          requestVersion,
          currentVersion: aggregateVersionRef.current,
        });

        if (shouldApplyResponse) {
          setAggregate(nextAggregate);
        }

        setErrorMessage(null);

        if (shouldApplyResponse && !openedCapturedRef.current) {
          openedCapturedRef.current = true;
          safeCapture(
            AnalyticsEvent.RetroBoardOpened,
            buildBoardOpenedPayload(
              nextAggregate.board,
              nextAggregate.cards,
              nextAggregate.participantsCount,
              role,
            ),
          );
        }
      } catch (error) {
        const normalized = normalizeError(error, "board");
        setErrorMessage(normalized.safeMessage);
        safeCapture(AnalyticsEvent.FrontendError, {
          area: "board",
          error_type: normalized.errorType,
          error_message_safe: normalized.safeMessage,
          route: `/board/${boardId}`,
          board_id: boardId,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [boardId, fetchBoardRequest, role, setAggregate],
  );

  React.useEffect(() => {
    void reload();
    const intervalId = window.setInterval(
      () => void reload(true),
      BOARD_POLL_INTERVAL_MS,
    );

    return () => window.clearInterval(intervalId);
  }, [reload]);

  return {
    aggregate,
    setAggregate,
    isLoading,
    errorMessage,
    reload,
  };
}
