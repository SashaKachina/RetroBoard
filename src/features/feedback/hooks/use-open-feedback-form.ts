"use client";

import * as React from "react";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import type { FeedbackForm } from "@/features/board/model/types";

type EnsureFeedbackForm = () => Promise<FeedbackForm | undefined>;

export function useOpenFeedbackForm(
  boardId: string,
  ensureFeedbackForm: EnsureFeedbackForm,
) {
  return React.useCallback(async () => {
    const form = await ensureFeedbackForm();

    if (!form) {
      throw new Error("Feedback form was not created.");
    }

    safeCapture(AnalyticsEvent.FeedbackFormOpened, {
      board_id: boardId,
      form_id: form.id,
    });
    window.location.assign(`/board/${boardId}/feedback${window.location.hash}`);
  }, [boardId, ensureFeedbackForm]);
}
