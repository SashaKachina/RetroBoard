"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { RetroCard } from "@/features/board/model/types";
import { normalizeError } from "@/shared/lib/errors";

type EditCardDialogProps = {
  card: RetroCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (
    cardId: string,
    text: string,
    authorName?: string,
  ) => Promise<void>;
};

export function EditCardDialog({
  card,
  open,
  onOpenChange,
  onUpdate,
}: EditCardDialogProps) {
  const [text, setText] = React.useState(card.text);
  const [authorName, setAuthorName] = React.useState(card.authorName ?? "");
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setText(card.text);
      setAuthorName(card.authorName ?? "");
    }
  }, [card.authorName, card.text, open]);

  const handleUpdate = async () => {
    if (!text.trim()) {
      toast.error("Карточка не может быть пустой");
      return;
    }

    setIsSaving(true);
    try {
      await onUpdate(card.id, text, authorName);
      onOpenChange(false);
      toast.success("Карточка обновлена");
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error("Не удалось обновить карточку", {
        description: normalized.safeMessage,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Редактировать карточку</DialogTitle>
          <DialogDescription>
            Обновите формулировку без изменения истории ретро.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor={`card-text-${card.id}`}>Текст</Label>
            <Textarea
              id={`card-text-${card.id}`}
              data-testid="edit-card-text"
              className="ph-no-capture"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`card-author-${card.id}`}>Автор</Label>
            <Input
              id={`card-author-${card.id}`}
              data-testid="edit-card-author"
              className="ph-no-capture"
              value={authorName}
              onChange={(event) => setAuthorName(event.target.value)}
              placeholder="Не указан"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Отмена
          </Button>
          <Button type="button" onClick={handleUpdate} disabled={isSaving}>
            {isSaving ? "Сохраняем..." : "Сохранить"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
