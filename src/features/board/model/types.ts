import type {
  MusicPlaybackState,
  MusicTrack,
} from "@/features/music/model/types";

export const BOARD_COLUMNS = ["good", "bad", "improvement"] as const;

export type BoardColumn = (typeof BOARD_COLUMNS)[number];

export type BoardStatus = "active" | "completed";

export type ParticipantRole = "facilitator" | "participant" | "unknown";

type TimerStatus = "idle" | "running" | "paused" | "completed";

export type TimerAction = "start" | "pause" | "resume" | "reset" | "complete";

export type ExportFormat = "pdf" | "png";

export type ExportStatus = "started" | "completed" | "failed";

type FeedbackFieldKey =
  | "useful"
  | "uncomfortable"
  | "problems"
  | "improvements"
  | "rating";

export type BoardSettings = {
  templateType: "qa_retro_default";
  defaultTimerMinutes: number;
};

export type TimerState = {
  durationSeconds: number;
  remainingSeconds: number;
  status: TimerStatus;
  startedAt?: string;
  pausedAt?: string;
};

export type Board = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  date: string;
  status: BoardStatus;
  settings: BoardSettings;
  timerState: TimerState;
  musicState: MusicPlaybackState;
  feedbackFormId?: string;
  completedAt?: string;
  exported: boolean;
};

export type RetroCard = {
  id: string;
  boardId: string;
  column: BoardColumn;
  text: string;
  authorName?: string;
  createdAt: string;
  updatedAt: string;
  order: number;
};

export type FeedbackField = {
  key: FeedbackFieldKey;
  label: string;
  type: "textarea" | "rating";
  required: boolean;
};

export type FeedbackForm = {
  id: string;
  boardId: string;
  title: string;
  isAnonymous: boolean;
  createdAt: string;
  fields: FeedbackField[];
};

export type BoardAggregate = {
  board: Board;
  cards: RetroCard[];
  musicTracks: MusicTrack[];
  feedbackForm?: FeedbackForm;
  participantsCount: number;
  feedbackSubmissionsCount: number;
};

export const COLUMN_META: Record<
  BoardColumn,
  {
    title: string;
    shortTitle: string;
    description: string;
  }
> = {
  good: {
    title: "Что было хорошо",
    shortTitle: "Хорошо",
    description: "Практики, решения и моменты, которые стоит сохранить.",
  },
  bad: {
    title: "Что было плохо",
    shortTitle: "Плохо",
    description: "Боли, блокеры и повторяющиеся проблемы в QA-процессе.",
  },
  improvement: {
    title: "Что будем делать, чтобы улучшить ситуацию",
    shortTitle: "Улучшения",
    description: "Конкретные действия, эксперименты и договоренности.",
  },
};

export const DEFAULT_TIMER_SECONDS = 10 * 60;

export const DEFAULT_FEEDBACK_FIELDS: FeedbackField[] = [
  {
    key: "useful",
    label: "Что было полезно?",
    type: "textarea",
    required: false,
  },
  {
    key: "uncomfortable",
    label: "Что было неудобно?",
    type: "textarea",
    required: false,
  },
  {
    key: "problems",
    label: "Какие проблемы стоит обсудить?",
    type: "textarea",
    required: false,
  },
  {
    key: "improvements",
    label: "Какие улучшения предлагаешь?",
    type: "textarea",
    required: false,
  },
  {
    key: "rating",
    label: "Оценка ретро",
    type: "rating",
    required: false,
  },
];
