import type {
  Board,
  BoardColumn,
  BoardSettings,
  BoardStatus,
  FeedbackField,
  FeedbackForm,
  RetroCard,
  TimerState,
} from "@/features/board/model/types";
import {
  DEFAULT_FEEDBACK_FIELDS,
  DEFAULT_TIMER_SECONDS,
} from "@/features/board/model/types";
import {
  DEFAULT_MUSIC_PLAYBACK_STATE,
  type MusicPlaybackState,
  type MusicTrack,
} from "@/features/music/model/types";

export type BoardRow = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  date: string;
  status: BoardStatus;
  settings_json: string;
  timer_json: string;
  music_json: string;
  feedback_form_id: string | null;
  completed_at: string | null;
  exported: number;
};

export type CardRow = {
  id: string;
  board_id: string;
  column_name: BoardColumn;
  text: string;
  author_name: string | null;
  created_at: string;
  updated_at: string;
  order_index: number;
};

export type FeedbackFormRow = {
  id: string;
  board_id: string;
  title: string;
  is_anonymous: number;
  created_at: string;
  fields_json: string;
};

export type CountRow = {
  count: number;
};

export type MaxOrderRow = {
  max_order: number | null;
};

export type MusicTrackRow = {
  id: string;
  title: string;
  file_name: string;
  mime_type: "audio/mpeg";
  size_bytes: number;
  created_at: string;
  updated_at: string;
};

export function mapBoardRow(row: BoardRow, timerState: TimerState): Board {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    date: row.date,
    status: row.status,
    settings: parseJson<BoardSettings>(row.settings_json, {
      templateType: "qa_retro_default",
      defaultTimerMinutes: DEFAULT_TIMER_SECONDS / 60,
    }),
    timerState,
    musicState: parseMusicPlaybackState(row.music_json),
    feedbackFormId: row.feedback_form_id ?? undefined,
    completedAt: row.completed_at ?? undefined,
    exported: row.exported === 1,
  };
}

export function mapCardRow(row: CardRow): RetroCard {
  return {
    id: row.id,
    boardId: row.board_id,
    column: row.column_name,
    text: row.text,
    authorName: row.author_name ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    order: row.order_index,
  };
}

export function mapFeedbackFormRow(row: FeedbackFormRow): FeedbackForm {
  return {
    id: row.id,
    boardId: row.board_id,
    title: row.title,
    isAnonymous: row.is_anonymous === 1,
    createdAt: row.created_at,
    fields: parseJson<FeedbackField[]>(
      row.fields_json,
      DEFAULT_FEEDBACK_FIELDS,
    ),
  };
}

export function mapMusicTrackRow(row: MusicTrackRow): MusicTrack {
  return {
    id: row.id,
    title: row.title,
    fileName: row.file_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function parseMusicPlaybackState(value: string): MusicPlaybackState {
  const parsed = parseJson<unknown>(value, DEFAULT_MUSIC_PLAYBACK_STATE);

  if (!parsed || typeof parsed !== "object") {
    return DEFAULT_MUSIC_PLAYBACK_STATE;
  }

  const state = parsed as Partial<MusicPlaybackState>;

  if (state.status === "stopped") {
    return DEFAULT_MUSIC_PLAYBACK_STATE;
  }

  if (
    state.status === "playing" &&
    typeof state.trackId === "string" &&
    state.trackId.length > 0 &&
    typeof state.startedAt === "string" &&
    state.startedAt.length > 0
  ) {
    return {
      status: "playing",
      trackId: state.trackId,
      startedAt: state.startedAt,
    };
  }

  return DEFAULT_MUSIC_PLAYBACK_STATE;
}
