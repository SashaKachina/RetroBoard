"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  FeedbackLoadingState,
  FeedbackSubmittedState,
  FeedbackUnavailableState,
} from "@/features/feedback/components/feedback-page-state";
import { useFeedbackForm } from "@/features/feedback/hooks/use-feedback-form";
import { FEEDBACK_TEXT_FIELDS } from "@/features/feedback/model/feedback-draft";

type FeedbackPageProps = {
  boardId: string;
};

export function FeedbackPage({ boardId }: FeedbackPageProps) {
  const [boardHash, setBoardHash] = React.useState("");
  const {
    aggregate,
    draft,
    isLoading,
    isSubmitting,
    submitted,
    updateTextAnswer,
    updateRating,
    submit,
  } = useFeedbackForm(boardId);

  React.useEffect(() => {
    setBoardHash(window.location.hash);
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  if (isLoading) {
    return <FeedbackLoadingState />;
  }

  if (!aggregate?.feedbackForm) {
    return <FeedbackUnavailableState boardId={boardId} boardHash={boardHash} />;
  }

  if (submitted) {
    return <FeedbackSubmittedState boardId={boardId} boardHash={boardHash} />;
  }

  return (
    <main className="min-h-svh bg-background px-5 py-8">
      <div className="mx-auto max-w-3xl">
        <Button asChild variant="ghost" className="mb-4">
          <Link href={`/board/${boardId}${boardHash}`}>
            <ArrowLeft className="size-4" />
            Back to board
          </Link>
        </Button>

        <Card>
          <CardHeader className="border-b">
            <p className="text-sm font-medium text-primary">
              Anonymous feedback
            </p>
            <CardTitle className="text-2xl">
              {aggregate.feedbackForm.title}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {aggregate.board.title}
            </p>
          </CardHeader>
          <CardContent className="p-6">
            <form className="grid gap-6" onSubmit={handleSubmit}>
              {FEEDBACK_TEXT_FIELDS.map(({ key, label }) => (
                <div key={key} className="grid gap-2">
                  <Label htmlFor={key}>{label}</Label>
                  <Textarea
                    id={key}
                    className="ph-no-capture min-h-28"
                    value={draft[key]}
                    onChange={(event) =>
                      updateTextAnswer(key, event.target.value)
                    }
                  />
                </div>
              ))}

              <Card className="bg-muted/30 shadow-none">
                <CardContent className="grid gap-3 p-4">
                  <Label>Оценка ретро</Label>
                  <RadioGroup
                    className="grid grid-cols-5 gap-2"
                    value={draft.rating?.toString() ?? ""}
                    onValueChange={(value) => updateRating(Number(value))}
                  >
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <Label
                        key={rating}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-md border bg-background px-3 py-2 text-sm"
                      >
                        <RadioGroupItem value={rating.toString()} />
                        {rating}
                      </Label>
                    ))}
                  </RadioGroup>
                </CardContent>
              </Card>

              <Button type="submit" disabled={isSubmitting}>
                <Send className="size-4" />
                {isSubmitting ? "Отправляем..." : "Отправить"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
