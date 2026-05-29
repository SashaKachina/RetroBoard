"use client";

import type { AnalyticsEventName } from "@/features/analytics/events";
import type { AnalyticsPayloadMap } from "@/features/analytics/types";
import { getPostHogClient } from "@/features/analytics/posthog-client";
import { sanitizeAnalyticsProperties } from "@/features/analytics/sanitizer";

export function safeCapture<TEvent extends AnalyticsEventName>(
  eventName: TEvent,
  properties: AnalyticsPayloadMap[TEvent],
) {
  try {
    const client = getPostHogClient();

    if (!client) {
      return;
    }

    client.capture(eventName, sanitizeAnalyticsProperties(properties));
  } catch {
    // Analytics must never break the product flow.
  }
}
