export const AnalyticsEvent = {
  RetroBoardCreated: "retro_board_created",
  RetroBoardOpened: "retro_board_opened",
  RetroCardCreated: "retro_card_created",
  RetroCardUpdated: "retro_card_updated",
  RetroCardDeleted: "retro_card_deleted",
  RetroCardMoved: "retro_card_moved",
  RetroTimerStarted: "retro_timer_started",
  RetroTimerPaused: "retro_timer_paused",
  RetroTimerResumed: "retro_timer_resumed",
  RetroTimerReset: "retro_timer_reset",
  RetroTimerCompleted: "retro_timer_completed",
  RetroExportStarted: "retro_export_started",
  RetroExportCompleted: "retro_export_completed",
  RetroExportFailed: "retro_export_failed",
  FeedbackFormCreated: "feedback_form_created",
  FeedbackFormOpened: "feedback_form_opened",
  FeedbackFormSubmitted: "feedback_form_submitted",
  RetroCompleted: "retro_completed",
  FrontendError: "frontend_error",
  StorageError: "storage_error",
} as const;

export type AnalyticsEventName =
  (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];
