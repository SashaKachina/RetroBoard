"use client";

import * as React from "react";
import { Plus, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { BoardColumn } from "@/features/board/model/types";
import { normalizeError } from "@/shared/lib/errors";
import { messages } from "@/shared/messages";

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
      toast.error(messages.cards.composer.emptyError);
      return;
    }

    setIsAdding(true);
    try {
      await onCreate(column, text, authorName);
      setText("");
      toast.success(messages.cards.composer.addedSuccess);
    } catch (error) {
      const normalized = normalizeError(error, "board");
      toast.error(messages.cards.composer.addFailed, {
        description: normalized.safeMessage,
      });
    } finally {
      setIsAdding(false);
    }
  };

  const isDisabled = disabled || isAdding;

  return (
    <div className="relative z-10 mx-3 mb-3 grid min-w-0 gap-2.5 rounded-2xl border border-border/50 bg-background/60 p-3 sm:mx-4 sm:p-3.5">
      <Textarea
        id={`new-card-${column}`}
        data-testid={`new-card-text-${column}`}
        maxLength={2000}
        className="ph-no-capture min-h-[5.5rem] resize-y rounded-none border-0 bg-transparent p-0 text-[14px] leading-6 shadow-none placeholder:whitespace-normal placeholder:break-words focus-visible:ring-0"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={messages.cards.composer.textPlaceholder}
        disabled={isDisabled}
      />
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
        <div className="relative min-w-0 flex-1">
          <User
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={`new-card-author-${column}`}
            data-testid={`new-card-author-${column}`}
            maxLength={80}
            className="ph-no-capture h-10 rounded-full border-border/60 bg-background pl-9 text-sm"
            value={authorName}
            onChange={(event) => setAuthorName(event.target.value)}
            placeholder={messages.cards.composer.authorPlaceholder}
            disabled={isDisabled}
          />
        </div>
        <Button
          type="button"
          data-testid={`add-card-${column}`}
          onClick={handleCreate}
          disabled={isDisabled}
          size="sm"
          className="h-10 sm:w-auto"
        >
          <Plus className="size-4" />
          {isAdding
            ? messages.cards.composer.adding
            : messages.cards.composer.add}
        </Button>
      </div>
    </div>
  );
}
