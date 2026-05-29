"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BoardColumn } from "@/features/board/model/types";
import { normalizeError } from "@/shared/lib/errors";

type CardComposerProps = {
  column: BoardColumn;
  disabled?: boolean;
  onCreate: (
    column: BoardColumn,
    text: string,
    authorName?: string,
  ) => Promise<void>;
};

export function CardComposer({
  column,
  disabled,
  onCreate,
}: CardComposerProps) {
  const [text, setText] = React.useState("");
  const [authorName, setAuthorName] = React.useState("");
  const [isAdding, setIsAdding] = React.useState(false);

  const handleCreate = async () => {
    if (!text.trim()) {
      toast.error("Добавьте текст карточки");
      return;
    }

    setIsAdding(true);
    try {
      await onCreate(column, text, authorName);
      setText("");
      toast.success("Карточка добавлена");
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error("Не удалось добавить карточку", {
        description: normalized.safeMessage,
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <CardContent className="grid gap-3 border-b p-4 pt-4">
      <div className="grid gap-2">
        <Label htmlFor={`new-card-${column}`}>Новая карточка</Label>
        <Textarea
          id={`new-card-${column}`}
          data-testid={`new-card-text-${column}`}
          className="ph-no-capture min-h-24"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Коротко и конкретно"
          disabled={disabled || isAdding}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`new-card-author-${column}`}>Автор</Label>
        <Input
          id={`new-card-author-${column}`}
          data-testid={`new-card-author-${column}`}
          className="ph-no-capture"
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          placeholder="Опционально"
          disabled={disabled || isAdding}
        />
      </div>
      <Button
        type="button"
        variant="secondary"
        data-testid={`add-card-${column}`}
        onClick={handleCreate}
        disabled={disabled || isAdding}
      >
        <Plus className="size-4" />
        {isAdding ? "Добавляем..." : "Добавить"}
      </Button>
    </CardContent>
  );
}
