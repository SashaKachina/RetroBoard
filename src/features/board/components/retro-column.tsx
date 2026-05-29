"use client";

import * as React from "react";
import { CheckCircle2, ListChecks, MinusCircle } from "lucide-react";
import { CardComposer } from "@/features/cards/components/card-composer";
import { EmptyCardList } from "@/features/cards/components/empty-card-list";
import { RetroCardItem } from "@/features/cards/components/retro-card-item";
import {
  COLUMN_META,
  type BoardColumn,
  type RetroCard,
} from "@/features/board/model/types";
import { cn } from "@/shared/lib/utils";

type RetroColumnProps = {
  column: BoardColumn;
  cards: RetroCard[];
  disabled?: boolean;
  onCreate: (
    column: BoardColumn,
    text: string,
    authorName?: string,
  ) => Promise<void>;
  onUpdate: (
    cardId: string,
    text: string,
    authorName?: string,
  ) => Promise<void>;
  onDelete: (cardId: string) => Promise<void>;
  onMove: (cardId: string, toColumn: BoardColumn) => Promise<void>;
};

const COLUMN_TONE: Record<
  BoardColumn,
  {
    icon: React.ReactNode;
    pill: string;
    glow: string;
  }
> = {
  good: {
    icon: <CheckCircle2 className="size-3.5" />,
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    glow: "from-emerald-500/10",
  },
  bad: {
    icon: <MinusCircle className="size-3.5" />,
    pill: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    glow: "from-rose-500/10",
  },
  improvement: {
    icon: <ListChecks className="size-3.5" />,
    pill: "bg-primary/12 text-primary",
    glow: "from-primary/12",
  },
};

export function RetroColumn({
  column,
  cards,
  disabled,
  onCreate,
  onUpdate,
  onDelete,
  onMove,
}: RetroColumnProps) {
  const meta = COLUMN_META[column];
  const tone = COLUMN_TONE[column];

  return (
    <section
      className="group/col relative flex min-h-[34rem] flex-col overflow-hidden rounded-3xl border border-border/60 bg-card/80 shadow-soft backdrop-blur transition-shadow hover:shadow-panel"
      data-testid={`retro-column-${column}`}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b to-transparent opacity-70",
          tone.glow,
        )}
      />

      <header className="relative z-10 px-5 pb-4 pt-5">
        <div className="flex items-center justify-between gap-3">
          <div
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight",
              tone.pill,
            )}
          >
            {tone.icon}
            {meta.shortTitle}
          </div>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {cards.length}
          </span>
        </div>
        <h2 className="mt-3 break-words text-[17px] font-semibold leading-tight tracking-tight text-foreground [overflow-wrap:anywhere]">
          {meta.title}
        </h2>
        <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
          {meta.description}
        </p>
      </header>

      <CardComposer column={column} disabled={disabled} onCreate={onCreate} />

      <div className="relative z-10 min-w-0 flex-1 space-y-2.5 px-3 pb-4 pt-3 sm:px-4">
        {cards.length === 0 ? (
          <EmptyCardList />
        ) : (
          cards.map((card) => (
            <RetroCardItem
              key={card.id}
              card={card}
              disabled={disabled}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onMove={onMove}
            />
          ))
        )}
      </div>
    </section>
  );
}
