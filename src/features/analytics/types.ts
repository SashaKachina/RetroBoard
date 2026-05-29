import type {
  BoardColumn,
  ExportFormat,
  ParticipantRole,
} from "@/features/board/model/types";
import type { AnalyticsEvent } from "@/features/analytics/events";
import type { ErrorArea } from "@/shared/lib/errors";

type SafeErrorPayload = {
  error_type: string;
  error_message_safe: string;
};

export type AnalyticsPayloadMap = {
  [AnalyticsEvent.RetroBoardCreated]: {
    board_id: string;
    template_type: "qa_retro_default";
    created_from: "web";
    has_feedback_form: boolean;
  };
  [AnalyticsEvent.RetroBoardOpened]: {
    board_id: string;
    role: ParticipantRole;
    cards_count: number;
    participants_count: number;
  };
  [AnalyticsEvent.RetroCardCreated]: {
    board_id: string;
    column: BoardColumn;
    text_length: number;
    cards_count_after_create: number;
  };
  [AnalyticsEvent.RetroCardUpdated]: {
    board_id: string;
    column: BoardColumn;
    old_text_length: number;
    new_text_length: number;
  };
  [AnalyticsEvent.RetroCardDeleted]: {
    board_id: string;
    column: BoardColumn;
    text_length: number;
  };
  [AnalyticsEvent.RetroCardMoved]: {
    board_id: string;
    from_column: BoardColumn;
    to_column: BoardColumn;
  };
  [AnalyticsEvent.RetroTimerStarted]: {
    board_id: string;
    duration_seconds: number;
  };
  [AnalyticsEvent.RetroTimerPaused]: {
    board_id: string;
    elapsed_seconds: number;
    remaining_seconds: number;
  };
  [AnalyticsEvent.RetroTimerResumed]: {
    board_id: string;
    remaining_seconds: number;
  };
  [AnalyticsEvent.RetroTimerReset]: {
    board_id: string;
    previous_remaining_seconds: number;
    duration_seconds: number;
  };
  [AnalyticsEvent.RetroTimerCompleted]: {
    board_id: string;
    planned_duration_seconds: number;
    actual_duration_seconds: number;
  };
  [AnalyticsEvent.RetroExportStarted]: {
    board_id: string;
    export_format: ExportFormat;
    cards_count: number;
  };
  [AnalyticsEvent.RetroExportCompleted]: {
    board_id: string;
    export_format: ExportFormat;
    cards_count: number;
    duration_ms: number;
  };
  [AnalyticsEvent.RetroExportFailed]: {
    board_id: string;
    export_format: ExportFormat;
  } & SafeErrorPayload;
  [AnalyticsEvent.FeedbackFormCreated]: {
    board_id: string;
    form_id: string;
  };
  [AnalyticsEvent.FeedbackFormOpened]: {
    board_id: string;
    form_id: string;
  };
  [AnalyticsEvent.FeedbackFormSubmitted]: {
    board_id: string;
    form_id: string;
    answers_count: number;
    average_text_length: number;
    has_rating: boolean;
  };
  [AnalyticsEvent.RetroCompleted]: {
    board_id: string;
    duration_minutes: number;
    participants_count: number;
    cards_total: number;
    good_cards_count: number;
    bad_cards_count: number;
    improvement_cards_count: number;
    exported: boolean;
    feedback_submissions_count: number;
  };
  [AnalyticsEvent.FrontendError]: {
    area: ErrorArea;
    route: string;
    board_id?: string;
  } & SafeErrorPayload;
  [AnalyticsEvent.StorageError]: {
    area: string;
    operation: "read" | "write" | "update" | "delete";
    board_id?: string;
  } & SafeErrorPayload;
};

export type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;
