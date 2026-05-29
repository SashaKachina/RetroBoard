import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  BOARD_COLUMNS,
  COLUMN_META,
  type BoardAggregate,
} from "@/features/board/model/types";
import {
  getCardCounts,
  getCardsByColumn,
} from "@/features/board/model/selectors";
import { formatDate } from "@/shared/lib/utils";

type ExportReportProps = {
  aggregate: BoardAggregate;
};

export function ExportReport({ aggregate }: ExportReportProps) {
  const { board, cards } = aggregate;
  const cardsByColumn = getCardsByColumn(cards);
  const counts = getCardCounts(cards);
  const improvementCards = cardsByColumn.improvement;

  return (
    <div className="qa-report-theme w-[1180px] bg-background p-10 text-foreground">
      <Card>
        <CardContent className="p-8">
          <div className="flex items-start justify-between gap-8">
            <div>
              <p className="text-sm font-semibold uppercase tracking-normal text-primary">
                QA Retro Report
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-normal">
                {board.title}
              </h1>
              <div className="mt-3 flex items-center gap-3 text-base text-muted-foreground">
                <span>{formatDate(board.date)}</span>
                <Badge
                  variant={
                    board.status === "completed" ? "success" : "secondary"
                  }
                >
                  {board.status === "completed" ? "Completed" : "Active"}
                </Badge>
              </div>
            </div>
            <div className="grid min-w-72 grid-cols-2 gap-3">
              <Metric label="Total" value={counts.total} />
              <Metric label="Good" value={counts.good} />
              <Metric label="Bad" value={counts.bad} />
              <Metric label="Actions" value={counts.improvement} />
            </div>
          </div>

          <Separator className="my-8" />

          <div className="grid grid-cols-3 gap-4">
            {BOARD_COLUMNS.map((column) => (
              <Card key={column} className="bg-background/60 shadow-none">
                <CardHeader className="p-4 pb-0">
                  <CardTitle className="text-lg">
                    {COLUMN_META[column].title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 p-4 pt-4">
                  {cardsByColumn[column].length === 0 ? (
                    <Alert className="border-dashed bg-card">
                      <AlertDescription>No cards</AlertDescription>
                    </Alert>
                  ) : (
                    cardsByColumn[column].map((card) => (
                      <Card key={card.id}>
                        <CardContent className="p-4">
                          <p className="whitespace-pre-wrap text-sm leading-6">
                            {card.text}
                          </p>
                          {card.authorName ? (
                            <CardDescription className="mt-3 text-xs">
                              {card.authorName}
                            </CardDescription>
                          ) : null}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Alert className="mt-8 border-emerald-200 bg-emerald-50 text-emerald-900">
            <AlertTitle className="text-xl">Improvement actions</AlertTitle>
            {improvementCards.length === 0 ? (
              <AlertDescription className="text-emerald-800">
                No improvement actions captured.
              </AlertDescription>
            ) : (
              <AlertDescription className="text-emerald-900">
                <ol className="mt-4 space-y-3">
                  {improvementCards.map((card, index) => (
                    <li key={card.id} className="flex gap-3 text-sm leading-6">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        {index + 1}
                      </span>
                      <span className="whitespace-pre-wrap">{card.text}</span>
                    </li>
                  ))}
                </ol>
              </AlertDescription>
            )}
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <Card className="bg-background shadow-none">
      <CardContent className="p-3">
        <div className="text-xs uppercase tracking-normal text-muted-foreground">
          {label}
        </div>
        <div className="mt-1 text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}
