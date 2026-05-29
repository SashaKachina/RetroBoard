"use client";

import * as React from "react";
import { LockKeyhole, Power } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { BoardStatus } from "@/features/board/model/types";
import { messages } from "@/shared/messages";

type CompleteRetroButtonProps = {
  status: BoardStatus;
  isBusy?: boolean;
  onComplete: () => Promise<void>;
};

export function CompleteRetroButton({
  status,
  isBusy,
  onComplete,
}: CompleteRetroButtonProps) {
  const [open, setOpen] = React.useState(false);
  const isCompleted = status === "completed";

  const handleComplete = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    await onComplete();
    setOpen(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={isCompleted ? "secondary" : "outline"}
          size="sm"
          disabled={isBusy || isCompleted}
        >
          {isCompleted ? (
            <LockKeyhole className="size-4" />
          ) : (
            <Power className="size-4" />
          )}
          {messages.board.complete}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {messages.board.completeConfirmTitle}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {messages.board.completeConfirmDescription}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={(event) => void handleComplete(event)}>
            {messages.board.completeConfirmAction}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
