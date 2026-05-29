"use client";

import posthog from "posthog-js";

let initialized = false;

export function getPostHogClient() {
  if (typeof window === "undefined") {
    return null;
  }

  const enabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

  if (!enabled || !key) {
    return null;
  }

  if (!initialized) {
    posthog.init(key, {
      api_host:
        process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com",
      capture_pageview: false,
      autocapture: false,
      disable_session_recording: true,
      loaded: (client) => {
        if (process.env.NEXT_PUBLIC_APP_ENV === "local") {
          client.debug();
        }
      },
    });

    initialized = true;
  }

  return posthog;
}
