"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  LogIn,
  Timer,
  Users,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LandingPreview } from "@/features/board/components/landing-preview";
import { useCreateBoard } from "@/features/board/hooks/use-create-board";

type LandingPageProps = {
  adminLoginError?: boolean;
};

export function LandingPage({ adminLoginError }: LandingPageProps) {
  const { title, setTitle, isCreating, createRetroBoard } = useCreateBoard();

  return (
    <main className="min-h-svh overflow-hidden bg-background">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">QA Retro Board</p>
            <p className="text-xs text-muted-foreground">
              functional testing team
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/auth/telegram/start">
              <LogIn className="size-4" />
              Войти через Telegram
            </Link>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <section className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl content-center gap-10 px-6 pb-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
        <div className="max-w-2xl">
          {adminLoginError ? (
            <Alert className="mb-5 bg-background/80">
              <AlertDescription>
                Не удалось выполнить вход через Telegram. Попробуйте ещё раз.
              </AlertDescription>
            </Alert>
          ) : null}
          <Badge variant="outline" className="mb-5 bg-background/70">
            Для ретро QA-команды 5-10 человек
          </Badge>
          <h1 className="text-balance text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
            Простая доска для редкого, но полезного QA-ретро
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
            Соберите наблюдения по качеству, обсудите проблемы и зафиксируйте
            конкретные улучшения без Jira-шумов, сложных ролей и лишнего
            обучения.
          </p>

          <Card className="mt-8 max-w-xl bg-card/90 backdrop-blur">
            <CardContent className="grid gap-4 p-4 sm:grid-cols-[1fr_auto]">
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Название ретро"
                aria-label="Название ретро"
              />
              <Button
                type="button"
                onClick={createRetroBoard}
                disabled={isCreating}
                className="min-w-44"
              >
                {isCreating ? "Создаем..." : "Создать ретро"}
                <ArrowRight className="size-4" />
              </Button>
            </CardContent>
          </Card>

          <div className="mt-6 grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-primary" />
              Открытая ссылка
            </div>
            <div className="flex items-center gap-2">
              <Timer className="size-4 text-primary" />
              Гибкий таймер
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 text-primary" />
              PDF и PNG отчет
            </div>
          </div>
        </div>

        <LandingPreview />
      </section>
    </main>
  );
}
