"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  createFeedbackForm,
  fetchBoard,
  submitFeedbackResponse,
} from "@/features/board/actions/board-api";
import type { BoardAggregate } from "@/features/board/model/types";
import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import {
  createInitialFeedbackDraft,
  getFeedbackAnswerStats,
  type FeedbackTextFieldKey,
} from "@/features/feedback/model/feedback-draft";
import { normalizeError } from "@/shared/lib/errors";

export function useFeedbackForm(boardId: string) {
  const [aggregate, setAggregate] = React.useState<BoardAggregate | null>(null);
  const [draft, setDraft] = React.useState(createInitialFeedbackDraft);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const loaded = await fetchBoard(boardId, "participant");
        const withForm = loaded.feedbackForm
          ? loaded
          : await createFeedbackForm(boardId);

        if (!cancelled) {
          setAggregate(withForm);
          if (withForm.feedbackForm) {
            safeCapture(AnalyticsEvent.FeedbackFormOpened, {
              board_id: boardId,
              form_id: withForm.feedbackForm.id,
            });
          }
        }
      } catch (error) {
        captureFeedbackError(error, boardId, "Не удалось открыть форму");
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [boardId]);

  const updateTextAnswer = React.useCallback(
    (key: FeedbackTextFieldKey, value: string) => {
      setDraft((current) => ({
        ...current,
        [key]: value,
      }));
    },
    [],
  );

  const updateRating = React.useCallback((rating: number) => {
    setDraft((current) => ({
      ...current,
      rating,
    }));
  }, []);

  const submit = React.useCallback(async () => {
    if (!aggregate?.feedbackForm) {
      return;
    }

    setIsSubmitting(true);

    try {
      await submitFeedbackResponse({
        boardId,
        formId: aggregate.feedbackForm.id,
        answers: {
          useful: draft.useful,
          uncomfortable: draft.uncomfortable,
          problems: draft.problems,
          improvements: draft.improvements,
        },
        rating: draft.rating,
      });

      const stats = getFeedbackAnswerStats(draft);

      safeCapture(AnalyticsEvent.FeedbackFormSubmitted, {
        board_id: boardId,
        form_id: aggregate.feedbackForm.id,
        answers_count: stats.answersCount,
        average_text_length: stats.averageTextLength,
        has_rating: stats.hasRating,
      });

      setSubmitted(true);
      toast.success("Спасибо, ответ сохранен");
    } catch (error) {
      captureFeedbackError(error, boardId, "Не удалось отправить ответ");
    } finally {
      setIsSubmitting(false);
    }
  }, [aggregate?.feedbackForm, boardId, draft]);

  return {
    aggregate,
    draft,
    isLoading,
    isSubmitting,
    submitted,
    updateTextAnswer,
    updateRating,
    submit,
  };
}

function captureFeedbackError(error: unknown, boardId: string, title: string) {
  const normalized = normalizeError(error, "feedback_form");
  toast.error(title, {
    description: normalized.safeMessage,
  });
  safeCapture(AnalyticsEvent.FrontendError, {
    area: "feedback_form",
    error_type: normalized.errorType,
    error_message_safe: normalized.safeMessage,
    route: `/board/${boardId}/feedback`,
    board_id: boardId,
  });
}
