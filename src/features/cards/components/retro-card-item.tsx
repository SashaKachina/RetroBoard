"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { DeleteCardDialog } from "@/features/cards/components/delete-card-dialog";
import { EditCardDialog } from "@/features/cards/components/edit-card-dialog";
import { RetroCardActions } from "@/features/cards/components/retro-card-actions";
import type { BoardColumn, RetroCard } from "@/features/board/model/types";
import { formatDateTime } from "@/shared/lib/utils";

type RetroCardItemProps = {
  card: RetroCard;
  disabled?: boolean;
  onUpdate: (
    cardId: string,
    text: string,
    authorName?: string,
  ) => Promise<void>;
  onDelete: (cardId: string) => Promise<void>;
  onMove: (cardId: string, toColumn: BoardColumn) => Promise<void>;
};

export function RetroCardItem({
  card,
  disabled,
  onUpdate,
  onDelete,
  onMove,
}: RetroCardItemProps) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  return (
    <Card
      className="group bg-background transition-colors hover:border-primary/40"
      data-testid={`retro-card-${card.id}`}
    >
      <CardContent className="p-3">
        <div className="flex items-start gap-3">
          <p className="ph-no-capture min-w-0 flex-1 whitespace-pre-wrap text-sm leading-6">
            {card.text}
          </p>
          <RetroCardActions
            card={card}
            disabled={disabled}
            onEdit={() => setEditOpen(true)}
            onDelete={() => setDeleteOpen(true)}
            onMove={onMove}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="ph-no-capture">
            {card.authorName || "Автор не указан"}
          </span>
          <span>·</span>
          <time dateTime={card.createdAt}>
            {formatDateTime(card.createdAt)}
          </time>
        </div>
      </CardContent>

      <EditCardDialog
        card={card}
        open={editOpen}
        onOpenChange={setEditOpen}
        onUpdate={onUpdate}
      />

      <DeleteCardDialog
        card={card}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDelete={onDelete}
      />
    </Card>
  );
}
