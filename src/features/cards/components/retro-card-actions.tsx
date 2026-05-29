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
      toast.success("Карточка перемещена");
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error("Не удалось переместить карточку", {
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
          className="size-8 opacity-70 group-hover:opacity-100"
          aria-label="Действия карточки"
          disabled={disabled}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Действия</DropdownMenuLabel>
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="size-4" />
          Редактировать
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Переместить</DropdownMenuSubTrigger>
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
          className="text-destructive focus:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="size-4" />
          Удалить
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
