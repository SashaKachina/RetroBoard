import type {
  BoardAggregate,
  BoardColumn,
  ExportFormat,
  ExportStatus,
  ParticipantRole,
  RetroCard,
} from "@/features/board/model/types";
import type { MusicActionInput } from "@/features/music/model/schemas";
import type { MusicTrack } from "@/features/music/model/types";
import type { TimerActionCommand } from "@/features/timer/model/timer";

export type CreateBoardInput = {
  title: string;
  date?: string;
};

export type CreateCardInput = {
  boardId: string;
  column: BoardColumn;
  text: string;
  authorName?: string;
};

export type UpdateCardInput = {
  boardId: string;
  cardId: string;
  text?: string;
  authorName?: string | null;
};

export type MoveCardInput = {
  boardId: string;
  cardId: string;
  toColumn: BoardColumn;
};

export type DeleteCardInput = {
  boardId: string;
  cardId: string;
};

export type UpsertParticipantInput = {
  boardId: string;
  participantId: string;
  role: ParticipantRole;
  displayName?: string;
};

export type CreateFeedbackResponseInput = {
  boardId: string;
  formId: string;
  response: string;
};

export type RecordExportInput = {
  boardId: string;
  format: ExportFormat;
  status: ExportStatus;
  durationMs?: number;
  errorType?: string;
};

export type UpdateTimerByActionInput = {
  boardId: string;
} & TimerActionCommand;

export type CreateMusicTrackInput = {
  title: string;
  fileName: string;
  mimeType: "audio/mpeg";
  sizeBytes: number;
};

export type UpdateMusicTrackTitleInput = {
  trackId: string;
  title: string;
};

export type UpdateMusicByActionInput = {
  boardId: string;
} & MusicActionInput;

export interface RetroRepository {
  createBoard(input: CreateBoardInput): BoardAggregate;
  getBoardAggregate(boardId: string): BoardAggregate | null;
  completeBoard(boardId: string): BoardAggregate;
  createCard(input: CreateCardInput): BoardAggregate;
  updateCard(input: UpdateCardInput): {
    aggregate: BoardAggregate;
    previousCard: RetroCard;
    updatedCard: RetroCard;
  };
  moveCard(input: MoveCardInput): {
    aggregate: BoardAggregate;
    previousCard: RetroCard;
    movedCard: RetroCard;
  };
  deleteCard(input: DeleteCardInput): {
    aggregate: BoardAggregate;
    deletedCard: RetroCard;
  };
  updateTimerByAction(input: UpdateTimerByActionInput): BoardAggregate;
  updateMusicByAction(input: UpdateMusicByActionInput): BoardAggregate;
  upsertFeedbackForm(boardId: string): BoardAggregate;
  createFeedbackResponse(input: CreateFeedbackResponseInput): BoardAggregate;
  upsertParticipant(input: UpsertParticipantInput): BoardAggregate;
  recordExport(input: RecordExportInput): void;
  listMusicTracks(): MusicTrack[];
  getMusicTrack(trackId: string): MusicTrack | null;
  createMusicTrack(input: CreateMusicTrackInput): MusicTrack;
  updateMusicTrackTitle(input: UpdateMusicTrackTitleInput): MusicTrack;
}
