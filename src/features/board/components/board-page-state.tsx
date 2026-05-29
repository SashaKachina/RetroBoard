"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function BoardLoadingState() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardContent className="flex items-center gap-4 p-5">
          <RefreshCw className="size-5 animate-spin text-primary" />
          <div className="flex-1">
            <p className="font-medium">Загружаем доску</p>
            <p className="text-sm text-muted-foreground">
              Проверяем ссылку и состояние ретро.
            </p>
            <div className="mt-3 grid gap-2">
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-2 w-2/3" />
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
      <Card className="w-full max-w-md">
        <CardContent className="grid gap-4 p-5">
          <Alert variant="destructive">
            <AlertTriangle className="size-5 text-destructive" />
            <AlertTitle>Доска не открылась</AlertTitle>
            <AlertDescription>
              {errorMessage ?? "Проверьте ссылку и попробуйте снова."}
            </AlertDescription>
          </Alert>
          <Button type="button" onClick={onRetry}>
            Повторить
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export function CompletedRetroBanner() {
  return (
    <Alert className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
      <AlertTitle>Ретро завершено</AlertTitle>
      <AlertDescription className="text-emerald-800 dark:text-emerald-200">
        Доску можно читать, экспортировать и открыть по ссылке.
      </AlertDescription>
    </Alert>
  );
}
