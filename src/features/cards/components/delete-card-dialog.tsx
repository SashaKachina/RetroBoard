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
import { messages } from "@/shared/messages";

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
      toast.success(messages.cards.delete.deletedSuccess);
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error(messages.cards.delete.deleteFailed, {
        description: normalized.safeMessage,
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{messages.cards.delete.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {messages.cards.delete.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={handleDelete}
          >
            {messages.common.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
