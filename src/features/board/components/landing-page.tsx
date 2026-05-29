"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  LogIn,
  Settings,
  Timer,
  Users,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { BackdropDecor } from "@/components/layout/backdrop-decor";
import { BrandMark } from "@/components/layout/brand-mark";
import { PageShell } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LandingPreview } from "@/features/board/components/landing-preview";
import { useCreateBoard } from "@/features/board/hooks/use-create-board";
import { messages } from "@/shared/messages";

type LandingPageProps = {
  adminOpenAccess?: boolean;
  adminLoginError?: boolean;
};

export function LandingPage({
  adminOpenAccess = true,
  adminLoginError,
}: LandingPageProps) {
  const { title, setTitle, isCreating, createRetroBoard } = useCreateBoard();

  return (
    <main className="relative min-h-svh overflow-hidden bg-background">
      <BackdropDecor />

      <AppHeader
        size="wide"
        actions={
          <>
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              {adminOpenAccess ? (
                <Link href="/admin">
                  <Settings className="size-4" />
                  {messages.landing.adminSettingsLink}
                </Link>
              ) : (
                <Link href="/auth/telegram/start">
                  <LogIn className="size-4" />
                  {messages.landing.telegramLoginLink}
                </Link>
              )}
            </Button>
            <ThemeToggle />
          </>
        }
      >
        <BrandMark />
      </AppHeader>

      <PageShell size="wide" className="pb-16 pt-10 sm:pb-24 sm:pt-16">
        <section className="grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16">
          <div className="max-w-2xl animate-fade-up">
            {adminLoginError ? (
              <Alert
                variant="destructive"
                className="mb-6 rounded-2xl border-destructive/30 bg-destructive/8"
              >
                <AlertDescription>
                  {messages.landing.telegramLoginError}
                </AlertDescription>
              </Alert>
            ) : null}

            <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1 text-[12px] font-medium tracking-tight text-muted-foreground shadow-soft backdrop-blur">
              <span className="size-1.5 rounded-full bg-primary" />
              {messages.landing.audiencePill}
            </span>

            <h1 className="mt-6 text-balance bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text text-[40px] font-semibold leading-[1.05] tracking-tightest text-transparent sm:text-[56px]">
              {messages.landing.heroTitle}
            </h1>

            <p className="mt-6 max-w-xl text-pretty text-lg leading-8 text-muted-foreground">
              {messages.landing.heroDescription}
            </p>

            <form
              className="mt-10 flex min-w-0 w-full flex-col gap-3 sm:flex-row sm:items-center"
              onSubmit={(event) => {
                event.preventDefault();
                void createRetroBoard();
              }}
            >
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={messages.landing.titlePlaceholder}
                aria-label={messages.landing.titleAriaLabel}
                maxLength={120}
                className="h-12 min-w-0 rounded-full bg-background px-5 text-base shadow-soft sm:flex-1"
              />
              <Button
                type="submit"
                size="lg"
                disabled={isCreating}
                className="h-12 rounded-full px-7 text-base"
              >
                {isCreating
                  ? messages.landing.submitInProgress
                  : messages.landing.submit}
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="mt-8 flex flex-wrap gap-2">
              <FeaturePill icon={<Users className="size-3.5" />}>
                {messages.landing.featureOpenLink}
              </FeaturePill>
              <FeaturePill icon={<Timer className="size-3.5" />}>
                {messages.landing.featureFlexibleTimer}
              </FeaturePill>
              <FeaturePill icon={<CalendarDays className="size-3.5" />}>
                {messages.landing.featurePdfPngReport}
              </FeaturePill>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:120ms]">
            <LandingPreview />
          </div>
        </section>
      </PageShell>
    </main>
  );
}

function FeaturePill({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 text-[13px] font-medium tracking-tight text-foreground/80 shadow-soft backdrop-blur">
      <span className="text-primary">{icon}</span>
      {children}
    </span>
  );
}

