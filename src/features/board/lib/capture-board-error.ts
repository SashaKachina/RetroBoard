import { AnalyticsEvent } from "@/features/analytics/events";
import { safeCapture } from "@/features/analytics/safe-capture";
import { normalizeError } from "@/shared/lib/errors";

type BoardErrorArea = "board" | "timer" | "feedback_form" | "music";

export function captureBoardError(
  error: unknown,
  boardId: string,
  area: BoardErrorArea,
) {
  const normalized = normalizeError(error, area);

  safeCapture(AnalyticsEvent.FrontendError, {
    area,
    error_type: normalized.errorType,
    error_message_safe: normalized.safeMessage,
    route: `/board/${boardId}`,
    board_id: boardId,
  });
}
