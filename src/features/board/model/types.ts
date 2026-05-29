import { messages } from "@/shared/messages";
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

export type BoardAggregate = {
  board: Board;
  cards: RetroCard[];
  musicTracks: MusicTrack[];
  participantsCount: number;
};

export const COLUMN_META: Record<
  BoardColumn,
  {
    title: string;
    shortTitle: string;
    description: string;
  }
> = {
  good: messages.columns.good,
  bad: messages.columns.bad,
  improvement: messages.columns.improvement,
};

export const DEFAULT_TIMER_SECONDS = 10 * 60;
