"use client";

import { CheckCircle2, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { messages } from "@/shared/messages";

export function BoardLoadingState() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md border-border/60 bg-card/80 backdrop-blur">
        <CardContent className="flex items-start gap-4 p-6">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <RefreshCw className="size-5 animate-spin" />
          </span>
          <div className="flex-1">
            <p className="text-base font-semibold tracking-tight">
              {messages.board.loadingTitle}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {messages.board.loadingDescription}
            </p>
            <div className="mt-4 grid gap-2">
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-2 w-2/3 rounded-full" />
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

type BoardUnavailableStateProps = {
  errorMessage?: string | null;
  onRetry: () => void;
};

export function BoardUnavailableState({
  errorMessage,
  onRetry,
}: BoardUnavailableStateProps) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md border-border/60">
        <CardContent className="grid gap-5 p-7 text-center">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              {messages.board.unavailableTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {errorMessage ?? messages.board.unavailableFallback}
            </p>
          </div>
          <Button type="button" onClick={onRetry} className="mx-auto min-w-40">
            {messages.common.retry}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export function CompletedRetroBanner() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 px-5 py-4 text-emerald-800 shadow-soft dark:text-emerald-200">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15">
        <CheckCircle2 className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold tracking-tight">
          {messages.board.completedBannerTitle}
        </h2>
        <p className="break-words text-xs leading-relaxed text-emerald-800/80 dark:text-emerald-200/80 [overflow-wrap:anywhere]">
          {messages.board.completedBannerDescription}
        </p>
      </div>
    </div>
  );
}
