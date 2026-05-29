"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { checkApiReachable } from "@/shared/lib/api";
import {
  INSECURE_CONTEXT_MESSAGE,
  isInsecureBrowserContext,
} from "@/shared/lib/secure-context";
import { messages } from "@/shared/messages";

type Status = "ok" | "insecure-context" | "api-unreachable";

export function DevServerStatusBanner() {
  const [status, setStatus] = React.useState<Status>("ok");

  React.useEffect(() => {
    let cancelled = false;

    async function verify() {
      if (isInsecureBrowserContext()) {
        if (!cancelled) {
          setStatus("insecure-context");
        }
        return;
      }

      if (process.env.NODE_ENV !== "development") {
        if (!cancelled) {
          setStatus("ok");
        }
        return;
      }

      const reachable = await checkApiReachable();

      if (!cancelled) {
        setStatus(reachable ? "ok" : "api-unreachable");
      }
    }

    void verify();

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void verify();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  if (status === "ok") {
    return null;
  }

  return (
    <div className="fixed inset-x-0 top-0 z-50 px-4 pt-3">
      <Alert
        variant="destructive"
        className="mx-auto max-w-3xl rounded-2xl border-destructive/30 bg-destructive/10 shadow-pop backdrop-blur"
      >
        <AlertDescription>
          {status === "insecure-context"
            ? INSECURE_CONTEXT_MESSAGE
            : ApiUnreachableMessage()}
        </AlertDescription>
      </Alert>
    </div>
  );
}

function ApiUnreachableMessage() {
  return (
    <>
      {messages.devBanner.serverUnreachablePrefix}
      <code className="rounded bg-destructive/15 px-1.5 py-0.5 text-[13px]">
        {messages.devBanner.serverUnreachableCommand}
      </code>
      {messages.devBanner.serverUnreachableMiddle}
      <code className="rounded bg-destructive/15 px-1.5 py-0.5 text-[13px]">
        {messages.devBanner.serverUnreachableUrl}
      </code>
      {messages.devBanner.serverUnreachableSuffix}
    </>
  );
}
