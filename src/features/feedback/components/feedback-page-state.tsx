import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type FeedbackStateProps = {
  boardId: string;
  boardHash?: string;
};

export function FeedbackLoadingState() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-xl">
        <CardContent className="grid gap-3 p-6">
          <p className="text-sm text-muted-foreground">Загружаем форму...</p>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </CardContent>
      </Card>
    </main>
  );
}

export function FeedbackUnavailableState({
  boardId,
  boardHash = "",
}: FeedbackStateProps) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-xl">
        <CardContent className="grid gap-4 p-6">
          <Alert variant="destructive">
            <AlertTitle>Форма недоступна</AlertTitle>
            <AlertDescription>
              Вернитесь к доске и попробуйте открыть обратную связь снова.
            </AlertDescription>
          </Alert>
          <Button asChild variant="outline">
            <Link href={`/board/${boardId}${boardHash}`}>
              Вернуться к доске
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export function FeedbackSubmittedState({
  boardId,
  boardHash = "",
}: FeedbackStateProps) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-xl">
        <CardContent className="grid gap-4 p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
          <div>
            <h1 className="text-xl font-semibold">Ответ сохранен</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Можно вернуться к доске и продолжить обсуждение.
            </p>
          </div>
          <Button asChild>
            <Link href={`/board/${boardId}${boardHash}`}>
              Вернуться к доске
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
