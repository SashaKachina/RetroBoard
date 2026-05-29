import { Inbox } from "lucide-react";
import { messages } from "@/shared/messages";

export function EmptyCardList() {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 bg-background/30 px-4 py-8 text-center">
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Inbox className="size-4" />
      </span>
      <p className="text-sm font-medium tracking-tight text-foreground/80">
        {messages.cards.empty.title}
      </p>
      <p className="text-xs text-muted-foreground">
        {messages.cards.empty.hint}
      </p>
    </div>
  );
}
