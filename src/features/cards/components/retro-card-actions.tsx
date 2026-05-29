"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BOARD_COLUMNS,
  COLUMN_META,
  type BoardColumn,
  type RetroCard,
} from "@/features/board/model/types";
import { normalizeError } from "@/shared/lib/errors";
import { messages } from "@/shared/messages";

type RetroCardActionsProps = {
  card: RetroCard;
  disabled?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (cardId: string, toColumn: BoardColumn) => Promise<void>;
};

export function RetroCardActions({
  card,
  disabled,
  onEdit,
  onDelete,
  onMove,
}: RetroCardActionsProps) {
  const handleMove = async (toColumn: BoardColumn) => {
    try {
      await onMove(card.id, toColumn);
      toast.success(messages.cards.actions.movedSuccess);
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error(messages.cards.actions.moveFailed, {
        description: normalized.safeMessage,
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-full text-muted-foreground opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:opacity-100 [@media(hover:none)]:opacity-100"
          aria-label={messages.cards.actions.menuAriaLabel}
          disabled={disabled}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>{messages.cards.actions.menuLabel}</DropdownMenuLabel>
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="size-4" />
          {messages.cards.actions.edit}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {messages.cards.actions.move}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {BOARD_COLUMNS.filter((column) => column !== card.column).map(
              (column) => (
                <DropdownMenuItem
                  key={column}
                  onClick={() => void handleMove(column)}
                >
                  {COLUMN_META[column].shortTitle}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="size-4" />
          {messages.cards.actions.delete}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
