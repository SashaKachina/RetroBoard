"use client";

import * as React from "react";
import { DeleteCardDialog } from "@/features/cards/components/delete-card-dialog";
import { EditCardDialog } from "@/features/cards/components/edit-card-dialog";
import { RetroCardActions } from "@/features/cards/components/retro-card-actions";
import type { BoardColumn, RetroCard } from "@/features/board/model/types";
import { formatDateTime } from "@/shared/lib/utils";
import { messages } from "@/shared/messages";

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
    <article
      className="group relative rounded-2xl border border-border/50 bg-card px-4 py-3 shadow-soft transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-panel"
      data-testid={`retro-card-${card.id}`}
    >
      <div className="flex items-start gap-3">
        <p className="ph-no-capture min-w-0 flex-1 break-words whitespace-pre-wrap text-[14px] leading-6 text-foreground/90 [overflow-wrap:anywhere]">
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
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tracking-tight text-muted-foreground">
        <span className="ph-no-capture min-w-0 break-words [overflow-wrap:anywhere]">
          {card.authorName || messages.cards.item.authorMissing}
        </span>
        <span aria-hidden>·</span>
        <time dateTime={card.createdAt}>{formatDateTime(card.createdAt)}</time>
      </div>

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
    </article>
  );
}
