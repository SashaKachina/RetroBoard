"use client";

import Link from "next/link";
import { ArrowRight, Home, Link2Off, Search } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { BackdropDecor } from "@/components/layout/backdrop-decor";
import { BrandMark } from "@/components/layout/brand-mark";
import { PageShell } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { messages } from "@/shared/messages";
import { cn } from "@/shared/lib/utils";

type GhostColumn = "good" | "bad" | "improvement";

const GHOST_COLUMNS: GhostColumn[] = ["good", "bad", "improvement"];

const COLUMN_TINT: Record<GhostColumn, string> = {
  good: "from-emerald-500/12 to-emerald-500/0 text-emerald-700 dark:text-emerald-300",
  bad: "from-rose-500/12 to-rose-500/0 text-rose-700 dark:text-rose-300",
  improvement: "from-primary/15 to-primary/0 text-primary",
};

export function NotFoundPage() {
  return (
    <main className="relative min-h-svh overflow-hidden bg-background">
      <BackdropDecor />

      <AppHeader
        size="wide"
        actions={<ThemeToggle />}
      >
        <BrandMark />
      </AppHeader>

      <PageShell
        size="wide"
        className="flex min-h-[calc(100svh-4.25rem)] flex-col items-center justify-center py-12 sm:py-16"
      >
        <section className="grid w-full items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1 text-[12px] font-medium tracking-tight text-muted-foreground shadow-soft backdrop-blur">
                <Link2Off className="size-3.5 text-primary" />
                {messages.notFound.badge}
              </span>

              <p
                aria-hidden
                className="mt-8 font-mono text-[clamp(5.5rem,18vw,9rem)] font-bold leading-[0.9] tracking-tightest"
              >
                <span className="bg-gradient-to-br from-primary via-primary/85 to-foreground/35 bg-clip-text text-transparent">
                  404
                </span>
              </p>

              <h1 className="mt-4 text-balance text-[32px] font-semibold leading-[1.08] tracking-tightest text-foreground sm:text-[40px]">
                {messages.notFound.title}
              </h1>

              <p className="mt-5 text-pretty text-lg leading-8 text-muted-foreground">
                {messages.notFound.description}
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full rounded-full px-7 text-base sm:w-auto"
                >
                  <Link href="/">
                    <Home className="size-4" />
                    {messages.common.back}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>

              <ul className="mt-10 flex flex-wrap justify-center gap-2 lg:justify-start">
                {messages.notFound.hints.map((hint) => (
                  <li key={hint}>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 text-[13px] font-medium tracking-tight text-foreground/80 shadow-soft backdrop-blur">
                      <Search className="size-3.5 text-primary" />
                      {hint}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:120ms]">
            <NotFoundBoardIllustration />
          </div>
        </section>
      </PageShell>
    </main>
  );
}

function NotFoundBoardIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
      <div className="absolute -inset-6 -z-10 rounded-[2.25rem] bg-gradient-to-br from-primary/15 via-transparent to-accent/30 blur-2xl" />

      <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/85 shadow-pop backdrop-blur">
        <div className="flex items-center justify-between gap-3 border-b border-border/50 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {messages.notFound.illustrationEyebrow}
            </p>
            <p className="mt-0.5 text-[15px] font-semibold tracking-tight text-foreground/70">
              {messages.notFound.illustrationTitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-muted-foreground/50" />
            {messages.notFound.illustrationStatus}
          </span>
        </div>

        <div className="grid gap-3 p-4 md:grid-cols-3">
          {GHOST_COLUMNS.map((column) => (
            <div
              key={column}
              className="rounded-2xl border border-dashed border-border/70 bg-background/50 p-3"
            >
              <div
                className={cn(
                  "mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-2.5 py-1 text-[11px] font-medium opacity-60",
                  COLUMN_TINT[column],
                )}
              >
                {messages.columns[column].shortTitle}
              </div>
              <div className="space-y-2">
                <div className="h-10 rounded-xl border border-dashed border-border/60 bg-muted/30" />
                <div className="h-8 w-4/5 rounded-xl border border-dashed border-border/50 bg-muted/20" />
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border/50 bg-muted/20 px-5 py-4 text-center">
          <p className="text-sm text-muted-foreground">
            {messages.notFound.illustrationFooter}
          </p>
        </div>
      </div>

      <div className="pointer-events-none absolute -right-2 top-1/2 -translate-y-1/2 rounded-2xl border border-border/60 bg-background/90 px-4 py-3 shadow-pop backdrop-blur sm:-right-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {messages.notFound.missingCardLabel}
        </p>
        <p className="mt-1 font-mono text-2xl font-semibold text-primary">?</p>
      </div>
    </div>
  );
}
