"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CardComposer } from "@/features/cards/components/card-composer";
import { EmptyCardList } from "@/features/cards/components/empty-card-list";
import { RetroCardItem } from "@/features/cards/components/retro-card-item";
import {
  COLUMN_META,
  type BoardColumn,
  type RetroCard,
} from "@/features/board/model/types";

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

  return (
    <Card
      className="flex min-h-[32rem] flex-col"
      data-testid={`retro-column-${column}`}
    >
      <CardHeader className="border-b p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{meta.title}</CardTitle>
            <CardDescription className="mt-1 leading-5">
              {meta.description}
            </CardDescription>
          </div>
          <Badge variant="secondary">{cards.length}</Badge>
        </div>
      </CardHeader>

      <CardComposer column={column} disabled={disabled} onCreate={onCreate} />

      <CardContent className="flex-1 space-y-3 p-4 pt-4">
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
      </CardContent>
    </Card>
  );
}
