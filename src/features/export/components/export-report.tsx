import { Sparkles } from "lucide-react";
import {
  BOARD_COLUMNS,
  COLUMN_META,
  type BoardAggregate,
  type BoardColumn,
} from "@/features/board/model/types";
import {
  getCardCounts,
  getCardsByColumn,
} from "@/features/board/model/selectors";
import { formatDate } from "@/shared/lib/utils";
import { formatActionsCount, messages } from "@/shared/messages";

type ExportReportProps = {
  aggregate: BoardAggregate;
};

const COLUMN_TINT: Record<BoardColumn, string> = {
  good: "bg-emerald-500/10 text-emerald-700",
  bad: "bg-rose-500/10 text-rose-700",
  improvement: "bg-primary/12 text-primary",
};

export function ExportReport({ aggregate }: ExportReportProps) {
  const { board, cards } = aggregate;
  const cardsByColumn = getCardsByColumn(cards);
  const counts = getCardCounts(cards);
  const improvementCards = cardsByColumn.improvement;

  return (
    <div className="qa-report-theme w-[1180px] bg-background p-10 font-sans text-foreground">
      <div className="rounded-3xl border border-border/60 bg-card p-10">
        <div className="flex items-start justify-between gap-10">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
              <Sparkles className="size-3.5" />
              {messages.export.report.eyebrow}
            </div>
            <h1 className="mt-4 break-words text-[44px] font-semibold leading-tight tracking-tightest [overflow-wrap:anywhere]">
              {board.title}
            </h1>
            <div className="mt-3 flex items-center gap-3 text-base text-muted-foreground">
              <span>{formatDate(board.date)}</span>
              <span aria-hidden>·</span>
              <span
                className={
                  board.status === "completed"
                    ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                    : "inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                }
              >
                {board.status === "completed"
                  ? messages.export.report.statusCompleted
                  : messages.export.report.statusActive}
              </span>
            </div>
          </div>
          <div className="grid min-w-80 grid-cols-2 gap-3">
            <Metric
              label={messages.export.report.metricTotal}
              value={counts.total}
              accent
            />
            <Metric
              label={messages.export.report.metricGood}
              value={counts.good}
            />
            <Metric
              label={messages.export.report.metricBad}
              value={counts.bad}
            />
            <Metric
              label={messages.export.report.metricActions}
              value={counts.improvement}
            />
          </div>
        </div>

        <div className="mt-10 h-px bg-border/60" />

        <div className="mt-10 grid grid-cols-3 gap-4">
          {BOARD_COLUMNS.map((column) => (
            <div
              key={column}
              className="rounded-2xl border border-border/50 bg-muted/30 p-4"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight ${COLUMN_TINT[column]}`}
                >
                  {COLUMN_META[column].shortTitle}
                </span>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  {cardsByColumn[column].length}
                </span>
              </div>
              <h2 className="mt-3 text-[15px] font-semibold tracking-tight">
                {COLUMN_META[column].title}
              </h2>

              <div className="mt-3 space-y-2.5">
                {cardsByColumn[column].length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border/60 bg-card/60 p-3 text-xs text-muted-foreground">
                    {messages.export.report.noCards}
                  </div>
                ) : (
                  cardsByColumn[column].map((card) => (
                    <div
                      key={card.id}
                      className="rounded-xl border border-border/40 bg-card p-3"
                    >
                      <p className="break-words whitespace-pre-wrap text-[13px] leading-6 [overflow-wrap:anywhere]">
                        {card.text}
                      </p>
                      {card.authorName ? (
                        <p className="mt-2 break-words text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                          {card.authorName}
                        </p>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-emerald-900">
              {messages.export.report.improvementActionsTitle}
            </h2>
            <span className="text-xs font-medium text-emerald-800/80">
              {formatActionsCount(improvementCards.length)}
            </span>
          </div>
          {improvementCards.length === 0 ? (
            <p className="mt-3 text-sm text-emerald-800/80">
              {messages.export.report.noImprovementActions}
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {improvementCards.map((card, index) => (
                <li
                  key={card.id}
                  className="flex min-w-0 gap-3 text-sm leading-6 text-emerald-950"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <span className="min-w-0 break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {card.text}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

type MetricProps = {
  label: string;
  value: number;
  accent?: boolean;
};

function Metric({ label, value, accent }: MetricProps) {
  return (
    <div
      className={
        accent
          ? "rounded-2xl border border-primary/20 bg-primary/8 p-4"
          : "rounded-2xl border border-border/50 bg-muted/30 p-4"
      }
    >
      <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </div>
      <div
        className={
          accent
            ? "mt-1 text-[28px] font-semibold tabular-nums tracking-tightest text-primary"
            : "mt-1 text-[28px] font-semibold tabular-nums tracking-tightest"
        }
      >
        {value}
      </div>
    </div>
  );
}
