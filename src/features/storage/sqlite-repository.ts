import { getDatabase } from "@/features/storage/db/connection";
import type {
  Board,
  BoardAggregate,
  BoardColumn,
  BoardSettings,
  BoardStatus,
  FeedbackForm,
  ParticipantRole,
  RetroCard,
  TimerState,
} from "@/features/board/model/types";
import {
  DEFAULT_FEEDBACK_FIELDS,
  DEFAULT_TIMER_SECONDS,
} from "@/features/board/model/types";
import { parseEncryptedPayload } from "@/features/board/model/encryption";
import {
  DEFAULT_MUSIC_PLAYBACK_STATE,
  type MusicTrack,
} from "@/features/music/model/types";
import {
  applyTimerAction,
  deriveTimerState,
} from "@/features/timer/model/timer";
import type {
  CreateBoardInput,
  CreateCardInput,
  CreateFeedbackResponseInput,
  CreateMusicTrackInput,
  DeleteCardInput,
  MoveCardInput,
  RecordExportInput,
  RetroRepository,
  UpdateCardInput,
  UpdateMusicByActionInput,
  UpdateMusicTrackTitleInput,
  UpdateTimerByActionInput,
  UpsertParticipantInput,
} from "@/features/storage/types";
import {
  mapBoardRow,
  mapCardRow,
  mapFeedbackFormRow,
  mapMusicTrackRow,
  parseJson,
  type BoardRow,
  type CardRow,
  type CountRow,
  type FeedbackFormRow,
  type MaxOrderRow,
  type MusicTrackRow,
} from "@/features/storage/sqlite-mappers";
import { AppError, normalizeError } from "@/shared/lib/errors";
import { generateId } from "@/shared/lib/utils";

type ParticipantLookupRow = {
  role: ParticipantRole;
  display_name: string | null;
};

export class SqliteRetroRepository implements RetroRepository {
  createBoard(input: CreateBoardInput): BoardAggregate {
    return this.withWriteStorageErrors("write", "board", undefined, () => {
      const now = new Date().toISOString();
      const boardId = generateId("board");
      const settings: BoardSettings = {
        templateType: "qa_retro_default",
        defaultTimerMinutes: DEFAULT_TIMER_SECONDS / 60,
      };
      const timerState: TimerState = {
        durationSeconds: DEFAULT_TIMER_SECONDS,
        remainingSeconds: DEFAULT_TIMER_SECONDS,
        status: "idle",
      };

      getDatabase()
        .prepare(
          `INSERT INTO boards (
            id, title, created_at, updated_at, date, status,
            settings_json, timer_json, music_json, exported
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          boardId,
          input.title,
          now,
          now,
          input.date ?? now,
          "active",
          JSON.stringify(settings),
          JSON.stringify(timerState),
          JSON.stringify(DEFAULT_MUSIC_PLAYBACK_STATE),
          0,
        );

      return this.requireAggregate(boardId);
    });
  }

  getBoardAggregate(boardId: string): BoardAggregate | null {
    return this.withStorageErrors("read", "board", boardId, () =>
      this.readAggregate(boardId),
    );
  }

  completeBoard(boardId: string): BoardAggregate {
    return this.withWriteStorageErrors("update", "board", boardId, () => {
      const board = this.getBoard(boardId);

      if (!board) {
        throw new AppError("Board was not found.", 404, "board");
      }

      if (board.status === "completed") {
        return this.requireAggregate(boardId);
      }

      const now = new Date().toISOString();
      getDatabase()
        .prepare(
          `UPDATE boards
           SET status = 'completed',
               updated_at = ?,
               music_json = ?,
               completed_at = COALESCE(completed_at, ?)
           WHERE id = ?`,
        )
        .run(now, JSON.stringify(DEFAULT_MUSIC_PLAYBACK_STATE), now, boardId);

      return this.requireAggregate(boardId);
    });
  }

  createCard(input: CreateCardInput): BoardAggregate {
    return this.withWriteStorageErrors("write", "cards", input.boardId, () => {
      const now = new Date().toISOString();
      const cardId = generateId("card");
      this.requireWritableBoard(input.boardId);
      const nextOrder = this.getNextCardOrder(input.boardId, input.column);

      getDatabase()
        .prepare(
          `INSERT INTO cards (
            id, board_id, column_name, text, author_name, created_at, updated_at, order_index
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          cardId,
          input.boardId,
          input.column,
          input.text,
          input.authorName ?? null,
          now,
          now,
          nextOrder,
        );

      this.touchBoard(input.boardId, now);
      return this.requireAggregate(input.boardId);
    });
  }

  updateCard(input: UpdateCardInput) {
    return this.withWriteStorageErrors("update", "cards", input.boardId, () => {
      this.requireWritableBoard(input.boardId);
      const previousCard = this.requireCard(input.boardId, input.cardId);
      const now = new Date().toISOString();
      const nextText = input.text ?? previousCard.text;
      const nextAuthor =
        input.authorName === undefined
          ? (previousCard.authorName ?? null)
          : input.authorName;

      getDatabase()
        .prepare(
          `UPDATE cards
           SET text = ?, author_name = ?, updated_at = ?
           WHERE board_id = ? AND id = ?`,
        )
        .run(nextText, nextAuthor, now, input.boardId, input.cardId);

      this.touchBoard(input.boardId, now);

      return {
        aggregate: this.requireAggregate(input.boardId),
        previousCard,
        updatedCard: this.requireCard(input.boardId, input.cardId),
      };
    });
  }

  moveCard(input: MoveCardInput) {
    return this.withWriteStorageErrors("update", "cards", input.boardId, () => {
      this.requireWritableBoard(input.boardId);
      const previousCard = this.requireCard(input.boardId, input.cardId);
      const now = new Date().toISOString();
      const nextOrder = this.getNextCardOrder(input.boardId, input.toColumn);

      getDatabase()
        .prepare(
          `UPDATE cards
           SET column_name = ?, order_index = ?, updated_at = ?
           WHERE board_id = ? AND id = ?`,
        )
        .run(input.toColumn, nextOrder, now, input.boardId, input.cardId);

      this.touchBoard(input.boardId, now);

      return {
        aggregate: this.requireAggregate(input.boardId),
        previousCard,
        movedCard: this.requireCard(input.boardId, input.cardId),
      };
    });
  }

  deleteCard(input: DeleteCardInput) {
    return this.withWriteStorageErrors("delete", "cards", input.boardId, () => {
      this.requireWritableBoard(input.boardId);
      const deletedCard = this.requireCard(input.boardId, input.cardId);
      const now = new Date().toISOString();

      getDatabase()
        .prepare("DELETE FROM cards WHERE board_id = ? AND id = ?")
        .run(input.boardId, input.cardId);

      this.touchBoard(input.boardId, now);

      return {
        aggregate: this.requireAggregate(input.boardId),
        deletedCard,
      };
    });
  }

  updateTimerByAction(input: UpdateTimerByActionInput): BoardAggregate {
    return this.withWriteStorageErrors("update", "timer", input.boardId, () => {
      const now = new Date();
      const timerState = this.requireStoredWritableTimer(input.boardId);
      const nextTimerState = applyTimerAction(timerState, input, now);

      getDatabase()
        .prepare(
          "UPDATE boards SET timer_json = ?, updated_at = ? WHERE id = ?",
        )
        .run(JSON.stringify(nextTimerState), now.toISOString(), input.boardId);

      return this.requireAggregate(input.boardId);
    });
  }

  updateMusicByAction(input: UpdateMusicByActionInput): BoardAggregate {
    return this.withWriteStorageErrors("update", "music", input.boardId, () => {
      this.requireWritableBoard(input.boardId);
      const now = new Date().toISOString();
      const nextMusicState =
        input.action === "play"
          ? {
              status: "playing" as const,
              trackId: input.trackId,
              startedAt: now,
            }
          : DEFAULT_MUSIC_PLAYBACK_STATE;

      if (input.action === "play" && !this.getMusicTrackById(input.trackId)) {
        throw new AppError("Music track was not found.", 404, "music");
      }

      getDatabase()
        .prepare(
          "UPDATE boards SET music_json = ?, updated_at = ? WHERE id = ?",
        )
        .run(JSON.stringify(nextMusicState), now, input.boardId);

      return this.requireAggregate(input.boardId);
    });
  }

  upsertFeedbackForm(boardId: string): BoardAggregate {
    return this.withWriteStorageErrors(
      "write",
      "feedback_form",
      boardId,
      () => {
        this.requireWritableBoard(boardId);

        const existing = this.getFeedbackForm(boardId);
        if (existing) {
          return this.requireAggregate(boardId);
        }

        const now = new Date().toISOString();
        const formId = generateId("form");

        getDatabase()
          .prepare(
            `INSERT INTO feedback_forms (
            id, board_id, title, is_anonymous, created_at, fields_json
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(
            formId,
            boardId,
            "Feedback по QA Retro",
            1,
            now,
            JSON.stringify(DEFAULT_FEEDBACK_FIELDS),
          );

        getDatabase()
          .prepare(
            "UPDATE boards SET feedback_form_id = ?, updated_at = ? WHERE id = ?",
          )
          .run(formId, now, boardId);

        return this.requireAggregate(boardId);
      },
    );
  }

  createFeedbackResponse(input: CreateFeedbackResponseInput): BoardAggregate {
    return this.withWriteStorageErrors(
      "write",
      "feedback_form",
      input.boardId,
      () => {
        this.requireWritableBoard(input.boardId);
        const form = this.getFeedbackForm(input.boardId);

        if (!form || form.id !== input.formId) {
          throw new AppError(
            "Feedback form was not found.",
            404,
            "feedback_form",
          );
        }

        const now = new Date().toISOString();

        getDatabase()
          .prepare(
            `INSERT INTO feedback_responses (
            id, form_id, board_id, created_at, answers_json, rating
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(
            generateId("response"),
            input.formId,
            input.boardId,
            now,
            input.response,
            null,
          );

        this.touchBoard(input.boardId, now);
        return this.requireAggregate(input.boardId);
      },
    );
  }

  upsertParticipant(input: UpsertParticipantInput): BoardAggregate {
    const nextDisplayName = normalizeParticipantDisplayName(input);

    const unchangedAggregate = this.withStorageErrors(
      "read",
      "participants",
      input.boardId,
      () => {
        const board = this.getBoard(input.boardId);

        if (!board) {
          throw new AppError("Board was not found.", 404, "board");
        }

        if (board.status === "completed") {
          return this.requireAggregate(input.boardId);
        }

        const existing = this.getParticipant(
          input.boardId,
          input.participantId,
        );

        if (
          existing &&
          !this.hasParticipantChanges(existing, input, nextDisplayName)
        ) {
          return this.requireAggregate(input.boardId);
        }

        return null;
      },
    );

    if (unchangedAggregate) {
      return unchangedAggregate;
    }

    return this.withWriteStorageErrors(
      "write",
      "participants",
      input.boardId,
      () => {
        this.ensureBoardExists(input.boardId);
        const now = new Date().toISOString();
        const existing = this.getParticipant(
          input.boardId,
          input.participantId,
        );

        if (!existing) {
          getDatabase()
            .prepare(
              `INSERT INTO participants (
                id, board_id, display_name, role, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?)`,
            )
            .run(
              input.participantId,
              input.boardId,
              nextDisplayName ?? null,
              input.role,
              now,
              now,
            );

          return this.requireAggregate(input.boardId);
        }

        if (this.hasParticipantChanges(existing, input, nextDisplayName)) {
          getDatabase()
            .prepare(
              `UPDATE participants
               SET role = ?, display_name = ?, updated_at = ?
               WHERE id = ? AND board_id = ?`,
            )
            .run(
              input.role,
              nextDisplayName === undefined
                ? existing.display_name
                : nextDisplayName,
              now,
              input.participantId,
              input.boardId,
            );
        }

        return this.requireAggregate(input.boardId);
      },
    );
  }

  recordExport(input: RecordExportInput): void {
    this.withWriteStorageErrors("write", "export", input.boardId, () => {
      const now = new Date().toISOString();

      this.ensureBoardExists(input.boardId);
      getDatabase()
        .prepare(
          `INSERT INTO export_results (
            id, board_id, format, status, created_at, duration_ms, error_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          generateId("export"),
          input.boardId,
          input.format,
          input.status,
          now,
          input.durationMs ?? null,
          input.errorType ?? null,
        );

      if (input.status === "completed") {
        getDatabase()
          .prepare(
            "UPDATE boards SET exported = 1, updated_at = ? WHERE id = ?",
          )
          .run(now, input.boardId);
      }
    });
  }

  listMusicTracks(): MusicTrack[] {
    return this.withStorageErrors("read", "music", undefined, () =>
      this.getMusicTracks(),
    );
  }

  getMusicTrack(trackId: string): MusicTrack | null {
    return this.withStorageErrors("read", "music", undefined, () =>
      this.getMusicTrackById(trackId),
    );
  }

  createMusicTrack(input: CreateMusicTrackInput): MusicTrack {
    return this.withWriteStorageErrors("write", "music", undefined, () => {
      const now = new Date().toISOString();
      const trackId = generateId("music");

      getDatabase()
        .prepare(
          `INSERT INTO music_tracks (
            id, title, file_name, mime_type, size_bytes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          trackId,
          input.title,
          input.fileName,
          input.mimeType,
          input.sizeBytes,
          now,
          now,
        );

      return this.requireMusicTrack(trackId);
    });
  }

  updateMusicTrackTitle(input: UpdateMusicTrackTitleInput): MusicTrack {
    return this.withWriteStorageErrors("update", "music", undefined, () => {
      const existing = this.getMusicTrackById(input.trackId);

      if (!existing) {
        throw new AppError("Music track was not found.", 404, "music");
      }

      const now = new Date().toISOString();

      getDatabase()
        .prepare(
          `UPDATE music_tracks
           SET title = ?, updated_at = ?
           WHERE id = ?`,
        )
        .run(input.title, now, input.trackId);

      return this.requireMusicTrack(input.trackId);
    });
  }

  private readAggregate(boardId: string): BoardAggregate | null {
    const board = this.getBoard(boardId);

    if (!board) {
      return null;
    }

    return {
      board,
      cards: this.getCards(boardId),
      musicTracks: this.getMusicTracks(),
      feedbackForm: this.getFeedbackForm(boardId) ?? undefined,
      participantsCount: this.getCount(
        "SELECT COUNT(*) as count FROM participants WHERE board_id = ?",
        boardId,
      ),
      feedbackSubmissionsCount: this.getCount(
        "SELECT COUNT(*) as count FROM feedback_responses WHERE board_id = ?",
        boardId,
      ),
    };
  }

  private requireAggregate(boardId: string): BoardAggregate {
    const aggregate = this.readAggregate(boardId);

    if (!aggregate) {
      throw new AppError("Board was not found.", 404, "board");
    }

    return aggregate;
  }

  private getBoard(boardId: string): Board | null {
    const row = getDatabase()
      .prepare("SELECT * FROM boards WHERE id = ?")
      .get(boardId) as BoardRow | undefined;

    if (!row) {
      return null;
    }

    this.requireEncryptedStorageValue(row.title);

    const timerState = deriveTimerState(
      parseJson<TimerState>(row.timer_json, {
        durationSeconds: DEFAULT_TIMER_SECONDS,
        remainingSeconds: DEFAULT_TIMER_SECONDS,
        status: "idle",
      }),
    );

    return mapBoardRow(row, timerState);
  }

  private getCards(boardId: string): RetroCard[] {
    const rows = getDatabase()
      .prepare(
        `SELECT * FROM cards
         WHERE board_id = ?
         ORDER BY column_name, order_index, created_at`,
      )
      .all(boardId) as CardRow[];

    for (const row of rows) {
      this.requireEncryptedStorageValue(row.text);
      this.requireEncryptedStorageValue(row.author_name);
    }

    return rows.map(mapCardRow);
  }

  private getFeedbackForm(boardId: string): FeedbackForm | null {
    const row = getDatabase()
      .prepare("SELECT * FROM feedback_forms WHERE board_id = ?")
      .get(boardId) as FeedbackFormRow | undefined;

    if (!row) {
      return null;
    }

    return mapFeedbackFormRow(row);
  }

  private getMusicTracks(): MusicTrack[] {
    const rows = getDatabase()
      .prepare("SELECT * FROM music_tracks ORDER BY title, created_at")
      .all() as MusicTrackRow[];

    return rows.map(mapMusicTrackRow);
  }

  private getMusicTrackById(trackId: string): MusicTrack | null {
    const row = getDatabase()
      .prepare("SELECT * FROM music_tracks WHERE id = ?")
      .get(trackId) as MusicTrackRow | undefined;

    return row ? mapMusicTrackRow(row) : null;
  }

  private requireMusicTrack(trackId: string): MusicTrack {
    const track = this.getMusicTrackById(trackId);

    if (!track) {
      throw new AppError("Music track was not found.", 404, "music");
    }

    return track;
  }

  private requireStoredWritableTimer(boardId: string): TimerState {
    const row = getDatabase()
      .prepare("SELECT status, timer_json FROM boards WHERE id = ?")
      .get(boardId) as { status: BoardStatus; timer_json: string } | undefined;

    if (!row) {
      throw new AppError("Board was not found.", 404, "board");
    }

    if (row.status === "completed") {
      throw new AppError("Completed retro is read-only.", 409, "board");
    }

    return parseJson<TimerState>(row.timer_json, {
      durationSeconds: DEFAULT_TIMER_SECONDS,
      remainingSeconds: DEFAULT_TIMER_SECONDS,
      status: "idle",
    });
  }

  private getParticipant(
    boardId: string,
    participantId: string,
  ): ParticipantLookupRow | undefined {
    return getDatabase()
      .prepare(
        `SELECT role, display_name
         FROM participants
         WHERE id = ? AND board_id = ?`,
      )
      .get(participantId, boardId) as ParticipantLookupRow | undefined;
  }

  private hasParticipantChanges(
    existing: ParticipantLookupRow,
    input: UpsertParticipantInput,
    nextDisplayName: string | null | undefined,
  ) {
    const displayNameChanged =
      nextDisplayName !== undefined &&
      existing.display_name !== nextDisplayName;

    return existing.role !== input.role || displayNameChanged;
  }

  private getNextCardOrder(boardId: string, column: BoardColumn) {
    const row = getDatabase()
      .prepare(
        `SELECT MAX(order_index) as max_order
         FROM cards
         WHERE board_id = ? AND column_name = ?`,
      )
      .get(boardId, column) as MaxOrderRow | undefined;

    return (row?.max_order ?? 0) + 1;
  }

  private requireCard(boardId: string, cardId: string): RetroCard {
    const row = getDatabase()
      .prepare("SELECT * FROM cards WHERE board_id = ? AND id = ?")
      .get(boardId, cardId) as CardRow | undefined;

    if (!row) {
      throw new AppError("Card was not found.", 404, "board");
    }

    this.requireEncryptedStorageValue(row.text);
    this.requireEncryptedStorageValue(row.author_name);

    return mapCardRow(row);
  }

  private ensureBoardExists(boardId: string) {
    const row = getDatabase()
      .prepare("SELECT id FROM boards WHERE id = ?")
      .get(boardId) as { id: string } | undefined;

    if (!row) {
      throw new AppError("Board was not found.", 404, "board");
    }
  }

  private requireWritableBoard(boardId: string) {
    const board = this.getBoard(boardId);

    if (!board) {
      throw new AppError("Board was not found.", 404, "board");
    }

    if (board.status === "completed") {
      throw new AppError("Completed retro is read-only.", 409, "board");
    }
  }

  private getCount(sql: string, boardId: string) {
    const row = getDatabase().prepare(sql).get(boardId) as CountRow | undefined;
    return row?.count ?? 0;
  }

  private touchBoard(boardId: string, updatedAt: string) {
    getDatabase()
      .prepare("UPDATE boards SET updated_at = ? WHERE id = ?")
      .run(updatedAt, boardId);
  }

  private requireEncryptedStorageValue(value: string | null | undefined) {
    if (!value) {
      return;
    }

    try {
      parseEncryptedPayload(value);
    } catch {
      throw new AppError("Encrypted board data is invalid.", 500, "storage");
    }
  }

  private withWriteStorageErrors<T>(
    operation: "write" | "update" | "delete",
    area: string,
    boardId: string | undefined,
    callback: () => T,
  ) {
    return this.withStorageErrors(operation, area, boardId, () =>
      this.withTransaction(callback),
    );
  }

  private withTransaction<T>(callback: () => T) {
    const database = getDatabase();

    database.exec("BEGIN IMMEDIATE");
    try {
      const result = callback();
      database.exec("COMMIT");
      return result;
    } catch (error) {
      try {
        database.exec("ROLLBACK");
      } catch {
        // Preserve the original storage error.
      }
      throw error;
    }
  }

  private withStorageErrors<T>(
    operation: "read" | "write" | "update" | "delete",
    area: string,
    boardId: string | undefined,
    callback: () => T,
  ) {
    try {
      return callback();
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      const normalized = normalizeError(error, "storage");
      throw new AppError(
        `Storage ${operation} failed in ${area}. ${normalized.safeMessage}`,
        500,
        "storage",
      );
    }
  }
}

function normalizeParticipantDisplayName(input: UpsertParticipantInput) {
  return input.displayName === undefined
    ? undefined
    : input.displayName || null;
}
