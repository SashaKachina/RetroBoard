export type FeedbackTextFieldKey =
  | "useful"
  | "uncomfortable"
  | "problems"
  | "improvements";

type FeedbackDraft = Record<FeedbackTextFieldKey, string> & {
  rating?: number;
};

export const FEEDBACK_TEXT_FIELDS: ReadonlyArray<{
  key: FeedbackTextFieldKey;
  label: string;
}> = [
  { key: "useful", label: "Что было полезно?" },
  { key: "uncomfortable", label: "Что было неудобно?" },
  { key: "problems", label: "Какие проблемы стоит обсудить?" },
  { key: "improvements", label: "Какие улучшения предлагаешь?" },
];

export function createInitialFeedbackDraft(): FeedbackDraft {
  return {
    useful: "",
    uncomfortable: "",
    problems: "",
    improvements: "",
  };
}

export function getFeedbackAnswerStats(draft: FeedbackDraft) {
  const answerValues = FEEDBACK_TEXT_FIELDS.map(({ key }) => draft[key]).filter(
    (value) => value.trim().length > 0,
  );
  const averageTextLength =
    answerValues.length > 0
      ? Math.round(
          answerValues.reduce((sum, value) => sum + value.length, 0) /
            answerValues.length,
        )
      : 0;

  return {
    answersCount: answerValues.length,
    averageTextLength,
    hasRating: typeof draft.rating === "number",
  };
}
