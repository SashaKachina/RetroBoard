import { CheckCircle2, ListChecks, Sparkles } from "lucide-react";
import { COLUMN_META, type BoardColumn } from "@/features/board/model/types";
import { cn } from "@/shared/lib/utils";
import { messages } from "@/shared/messages";

const PREVIEW_CARDS: Record<BoardColumn, readonly string[]> = {
  good: messages.landing.preview.cards.good,
  bad: messages.landing.preview.cards.bad,
  improvement: messages.landing.preview.cards.improvement,
};

const COLUMN_ICON: Record<BoardColumn, React.ReactNode> = {
  good: <CheckCircle2 className="size-3.5" />,
  bad: <Sparkles className="size-3.5" />,
  improvement: <ListChecks className="size-3.5" />,
};

const COLUMN_TINT: Record<BoardColumn, string> = {
  good: "from-emerald-500/12 to-emerald-500/0 text-emerald-700 dark:text-emerald-300",
  bad: "from-rose-500/12 to-rose-500/0 text-rose-700 dark:text-rose-300",
  improvement:
    "from-primary/15 to-primary/0 text-primary",
};

export function LandingPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2.25rem] bg-gradient-to-br from-primary/15 via-transparent to-accent/30 blur-2xl" />

      <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/85 shadow-pop backdrop-blur">
        <div className="flex items-center justify-between gap-3 border-b border-border/50 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              {messages.landing.preview.eyebrow}
            </p>
            <p className="mt-0.5 text-[15px] font-semibold tracking-tight">
              {messages.landing.preview.title}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
            {messages.landing.preview.activeBadge}
          </span>
        </div>

        <div className="grid gap-3 p-4 md:grid-cols-3">
          {(Object.keys(PREVIEW_CARDS) as BoardColumn[]).map((column) => (
            <div
              key={column}
              className="rounded-2xl border border-border/50 bg-background/70 p-3"
            >
              <div
                className={cn(
                  "mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-2.5 py-1 text-[11px] font-medium",
                  COLUMN_TINT[column],
                )}
              >
                {COLUMN_ICON[column]}
                {COLUMN_META[column].shortTitle}
              </div>
              <div className="space-y-2">
                {PREVIEW_CARDS[column].map((text) => (
                  <div
                    key={text}
                    className="rounded-xl border border-border/40 bg-card px-3 py-2.5 text-[13px] leading-snug text-foreground/85 shadow-soft"
                  >
                    {text}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
