"use client";

import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { RetroCard } from "@/features/board/model/types";
import { normalizeError } from "@/shared/lib/errors";

type DeleteCardDialogProps = {
  card: RetroCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: (cardId: string) => Promise<void>;
};

export function DeleteCardDialog({
  card,
  open,
  onOpenChange,
  onDelete,
}: DeleteCardDialogProps) {
  const handleDelete = async () => {
    try {
      await onDelete(card.id);
      onOpenChange(false);
      toast.success("Карточка удалена");
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error("Не удалось удалить карточку", {
        description: normalized.safeMessage,
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить карточку?</AlertDialogTitle>
          <AlertDialogDescription>
            Действие нельзя отменить. Текст карточки будет удален с доски.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={handleDelete}
          >
            Удалить
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
