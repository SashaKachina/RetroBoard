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
          variant={isCompleted ? "secondary" : "default"}
          size="sm"
          disabled={isBusy || isCompleted}
        >
          {isCompleted ? (
            <LockKeyhole className="size-4" />
          ) : (
            <Power className="size-4" />
          )}
          Complete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Завершить ретро?</AlertDialogTitle>
          <AlertDialogDescription>
            Доска останется доступной по ссылке и в отчете, но статус сменится
            на completed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction onClick={(event) => void handleComplete(event)}>
            Завершить
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
