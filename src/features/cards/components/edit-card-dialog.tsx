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
import { messages } from "@/shared/messages";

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
      toast.error(messages.cards.edit.emptyError);
      return;
    }

    setIsSaving(true);
    try {
      await onUpdate(card.id, text, authorName);
      onOpenChange(false);
      toast.success(messages.cards.edit.updatedSuccess);
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error(messages.cards.edit.updateFailed, {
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
          <DialogTitle>{messages.cards.edit.title}</DialogTitle>
          <DialogDescription>
            {messages.cards.edit.description}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor={`card-text-${card.id}`}>
              {messages.cards.edit.textLabel}
            </Label>
            <Textarea
              id={`card-text-${card.id}`}
              data-testid="edit-card-text"
              maxLength={2000}
              className="ph-no-capture"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`card-author-${card.id}`}>
              {messages.cards.edit.authorLabel}
            </Label>
            <Input
              id={`card-author-${card.id}`}
              data-testid="edit-card-author"
              maxLength={80}
              className="ph-no-capture"
              value={authorName}
              onChange={(event) => setAuthorName(event.target.value)}
              placeholder={messages.cards.edit.authorPlaceholder}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {messages.common.cancel}
          </Button>
          <Button type="button" onClick={handleUpdate} disabled={isSaving}>
            {isSaving ? messages.common.saving : messages.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
