import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  closeDatabaseForTests,
  getDatabase,
} from "@/features/storage/db/connection";
import { SqliteRetroRepository } from "@/features/storage/sqlite-repository";
import {
  encryptStringForStorage,
  generateBoardKeyString,
} from "@/features/board/lib/e2ee";
import { AppError } from "@/shared/lib/errors";

let tempDir = "";

describe("SqliteRetroRepository", () => {
  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "qa-retro-test-"));
    process.env.RETRO_BOARD_DB_PATH = join(tempDir, "test.sqlite");
  });

  afterEach(() => {
    closeDatabaseForTests();
    delete process.env.RETRO_BOARD_DB_PATH;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("creates a board and persists card CRUD", () => {
    const repository = new SqliteRetroRepository();
    const title = encryptedValue();
    const firstText = encryptedValue();
    const updatedText = encryptedValue();
    const authorName = encryptedValue();
    const created = repository.createBoard({ title });

    assert.equal(created.board.title, title);

    const withCard = repository.createCard({
      boardId: created.board.id,
      column: "good",
      text: firstText,
      authorName,
    });

    assert.equal(withCard.cards.length, 1);

    const updated = repository.updateCard({
      boardId: created.board.id,
      cardId: withCard.cards[0].id,
      text: updatedText,
    });

    assert.equal(updated.updatedCard.text, updatedText);
    assert.equal(updated.updatedCard.authorName, authorName);

    const moved = repository.moveCard({
      boardId: created.board.id,
      cardId: withCard.cards[0].id,
      toColumn: "improvement",
    });

    assert.equal(moved.movedCard.column, "improvement");

    const deleted = repository.deleteCard({
      boardId: created.board.id,
      cardId: withCard.cards[0].id,
    });

    assert.equal(deleted.aggregate.cards.length, 0);
  });

  it("preserves card authors by default and clears them explicitly", () => {
    const repository = new SqliteRetroRepository();
    const originalAuthor = encryptedValue();
    const finalAuthor = encryptedValue();
    const created = repository.createBoard({ title: encryptedValue() });
    const withCard = repository.createCard({
      boardId: created.board.id,
      column: "good",
      text: encryptedValue(),
      authorName: originalAuthor,
    });
    const cardId = withCard.cards[0].id;

    const textOnlyUpdate = repository.updateCard({
      boardId: created.board.id,
      cardId,
      text: encryptedValue(),
    });

    assert.equal(textOnlyUpdate.updatedCard.authorName, originalAuthor);

    const clearedAuthor = repository.updateCard({
      boardId: created.board.id,
      cardId,
      text: encryptedValue(),
      authorName: null,
    });

    assert.equal(clearedAuthor.updatedCard.authorName, undefined);

    const renamedAuthor = repository.updateCard({
      boardId: created.board.id,
      cardId,
      text: encryptedValue(),
      authorName: finalAuthor,
    });

    assert.equal(renamedAuthor.updatedCard.authorName, finalAuthor);
  });

  it("applies board defaults while keeping encrypted metadata opaque", () => {
    const repository = new SqliteRetroRepository();
    const title = encryptedValue();
    const created = repository.createBoard({
      title,
      date: "2026-05-13T10:00:00.000Z",
    });

    assert.equal(created.board.title, title);
    assert.equal(created.board.date, "2026-05-13T10:00:00.000Z");
    assert.equal(created.board.status, "active");
    assert.equal(created.board.exported, false);
    assert.deepEqual(created.board.settings, {
      templateType: "qa_retro_default",
      defaultTimerMinutes: 10,
    });
    assert.deepEqual(created.board.timerState, {
      durationSeconds: 600,
      remainingSeconds: 600,
      status: "idle",
    });
  });

  it("keeps stable card order per column after create, move and delete", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;
    const firstText = encryptedValue();
    const secondText = encryptedValue();
    const badText = encryptedValue();
    const afterDeleteText = encryptedValue();
    const first = repository.createCard({
      boardId,
      column: "good",
      text: firstText,
    }).cards[0];
    const second = repository
      .createCard({
        boardId,
        column: "good",
        text: secondText,
      })
      .cards.find((card) => card.text === secondText);
    const bad = repository
      .createCard({
        boardId,
        column: "bad",
        text: badText,
      })
      .cards.find((card) => card.text === badText);

    assert.ok(second);
    assert.ok(bad);

    repository.moveCard({
      boardId,
      cardId: bad.id,
      toColumn: "good",
    });
    repository.deleteCard({ boardId, cardId: second.id });
    repository.createCard({
      boardId,
      column: "good",
      text: afterDeleteText,
    });

    const goodCards =
      repository
        .getBoardAggregate(boardId)
        ?.cards.filter((card) => card.column === "good") ?? [];

    assert.deepEqual(
      goodCards.map((card) => card.text),
      [firstText, badText, afterDeleteText],
    );
    assert.deepEqual(
      goodCards.map((card) => card.order),
      [first.order, 3, 4],
    );
  });

  it("stores feedback responses separately from cards", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const withForm = repository.upsertFeedbackForm(created.board.id);

    assert.ok(withForm.feedbackForm);

    const withResponse = repository.createFeedbackResponse({
      boardId: created.board.id,
      formId: withForm.feedbackForm?.id ?? "",
      response: encryptedValue(),
    });

    assert.equal(withResponse.cards.length, 0);
    assert.equal(withResponse.feedbackSubmissionsCount, 1);
  });

  it("does not persist sensitive plaintext in SQLite rows", async () => {
    const repository = new SqliteRetroRepository();
    const key = await generateBoardKeyString();
    const plaintext = {
      title: "Plaintext board title",
      card: "Plaintext card text",
      author: "Plaintext author",
      feedback: "Plaintext feedback answer",
    };
    const created = repository.createBoard({
      title: await encryptStringForStorage(plaintext.title, key),
    });
    const boardId = created.board.id;
    const withCard = repository.createCard({
      boardId,
      column: "good",
      text: await encryptStringForStorage(plaintext.card, key),
      authorName: await encryptStringForStorage(plaintext.author, key),
    });
    const withForm = repository.upsertFeedbackForm(boardId);

    repository.createFeedbackResponse({
      boardId,
      formId: withForm.feedbackForm?.id ?? "",
      response: await encryptStringForStorage(plaintext.feedback, key),
    });

    const boardRow = getDatabase()
      .prepare("SELECT title FROM boards WHERE id = ?")
      .get(boardId) as { title: string } | undefined;
    const cardRow = getDatabase()
      .prepare("SELECT text, author_name FROM cards WHERE id = ?")
      .get(withCard.cards[0].id) as
      | { text: string; author_name: string | null }
      | undefined;
    const responseRow = getDatabase()
      .prepare(
        "SELECT answers_json, rating FROM feedback_responses WHERE board_id = ?",
      )
      .get(boardId) as
      | { answers_json: string; rating: number | null }
      | undefined;
    const stored = [
      boardRow?.title,
      cardRow?.text,
      cardRow?.author_name,
      responseRow?.answers_json,
      responseRow?.rating?.toString(),
    ]
      .filter(Boolean)
      .join("\n");

    for (const value of Object.values(plaintext)) {
      assert.equal(stored.includes(value), false);
    }
    assert.equal(responseRow?.rating, null);
  });

  it("rejects legacy plaintext rows instead of returning them", () => {
    const repository = new SqliteRetroRepository();
    const now = new Date().toISOString();
    const boardId = "board_legacy_plaintext";

    getDatabase()
      .prepare(
        `INSERT INTO boards (
          id, title, created_at, updated_at, date, status,
          settings_json, timer_json, exported
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        boardId,
        "Legacy plaintext title",
        now,
        now,
        now,
        "active",
        JSON.stringify({
          templateType: "qa_retro_default",
          defaultTimerMinutes: 10,
        }),
        JSON.stringify({
          durationSeconds: 600,
          remainingSeconds: 600,
          status: "idle",
        }),
        0,
      );

    assert.throws(
      () => repository.getBoardAggregate(boardId),
      (error) =>
        error instanceof AppError &&
        error.status === 500 &&
        error.message === "Encrypted board data is invalid.",
    );
  });

  it("keeps feedback form creation idempotent and rejects mismatched form ids", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const first = repository.upsertFeedbackForm(created.board.id);
    const second = repository.upsertFeedbackForm(created.board.id);

    assert.ok(first.feedbackForm);
    assert.equal(second.feedbackForm?.id, first.feedbackForm?.id);

    assert.throws(
      () =>
        repository.createFeedbackResponse({
          boardId: created.board.id,
          formId: "form_from_another_board",
          response: encryptedValue(),
        }),
      (error) =>
        error instanceof AppError &&
        error.status === 404 &&
        error.message === "Feedback form was not found.",
    );
  });

  it("upserts participants without double-counting the same visitor", () => {
    const repository = new SqliteRetroRepository();
    const displayName = encryptedValue();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;

    const first = repository.upsertParticipant({
      boardId,
      participantId: "participant_1",
      role: "participant",
    });
    const sameVisitor = repository.upsertParticipant({
      boardId,
      participantId: "participant_1",
      role: "facilitator",
      displayName,
    });
    const newVisitor = repository.upsertParticipant({
      boardId,
      participantId: "participant_2",
      role: "participant",
    });

    assert.equal(first.participantsCount, 1);
    assert.equal(sameVisitor.participantsCount, 1);
    assert.equal(newVisitor.participantsCount, 2);

    const updatedParticipant = getDatabase()
      .prepare(
        "SELECT role, display_name FROM participants WHERE board_id = ? AND id = ?",
      )
      .get(boardId, "participant_1") as
      | { role: string; display_name: string | null }
      | undefined;

    assert.equal(updatedParticipant?.role, "facilitator");
    assert.equal(updatedParticipant?.display_name, displayName);
  });

  it("does not rewrite participant timestamps when polling sends unchanged role", () => {
    const repository = new SqliteRetroRepository();
    const firstDisplayName = encryptedValue();
    const secondDisplayName = encryptedValue();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;
    const participantId = "participant_1";
    const oldTimestamp = "2000-01-01T00:00:00.000Z";

    repository.upsertParticipant({
      boardId,
      participantId,
      role: "participant",
      displayName: firstDisplayName,
    });
    getDatabase()
      .prepare(
        "UPDATE participants SET updated_at = ? WHERE board_id = ? AND id = ?",
      )
      .run(oldTimestamp, boardId, participantId);

    const unchangedWriteTransactions = countWriteTransactions(() => {
      repository.upsertParticipant({
        boardId,
        participantId,
        role: "participant",
      });
    });

    const unchangedParticipant = getDatabase()
      .prepare(
        "SELECT role, display_name, updated_at FROM participants WHERE board_id = ? AND id = ?",
      )
      .get(boardId, participantId) as
      | { role: string; display_name: string | null; updated_at: string }
      | undefined;

    assert.equal(unchangedParticipant?.role, "participant");
    assert.equal(unchangedParticipant?.display_name, firstDisplayName);
    assert.equal(unchangedParticipant?.updated_at, oldTimestamp);
    assert.equal(unchangedWriteTransactions, 0);

    const changedWriteTransactions = countWriteTransactions(() => {
      repository.upsertParticipant({
        boardId,
        participantId,
        role: "facilitator",
        displayName: secondDisplayName,
      });
    });

    const changedParticipant = getDatabase()
      .prepare(
        "SELECT role, display_name, updated_at FROM participants WHERE board_id = ? AND id = ?",
      )
      .get(boardId, participantId) as
      | { role: string; display_name: string | null; updated_at: string }
      | undefined;

    assert.equal(changedParticipant?.role, "facilitator");
    assert.equal(changedParticipant?.display_name, secondDisplayName);
    assert.notEqual(changedParticipant?.updated_at, oldTimestamp);
    assert.equal(changedWriteTransactions, 1);
  });

  it("does not add participants after the retro is completed", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;

    repository.upsertParticipant({
      boardId,
      participantId: "participant_1",
      role: "participant",
    });
    repository.completeBoard(boardId);

    const afterCompletedOpen = repository.upsertParticipant({
      boardId,
      participantId: "participant_2",
      role: "participant",
    });
    const storedParticipant = getDatabase()
      .prepare("SELECT id FROM participants WHERE board_id = ? AND id = ?")
      .get(boardId, "participant_2") as { id: string } | undefined;

    assert.equal(afterCompletedOpen.participantsCount, 1);
    assert.equal(storedParticipant, undefined);
  });

  it("derives completed timers during reads without rewriting stored timer json", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;
    const storedTimer = {
      durationSeconds: 60,
      remainingSeconds: 1,
      status: "running",
      startedAt: "2000-01-01T00:00:00.000Z",
    };
    const storedTimerJson = JSON.stringify(storedTimer);

    getDatabase()
      .prepare("UPDATE boards SET timer_json = ? WHERE id = ?")
      .run(storedTimerJson, boardId);

    const aggregate = repository.getBoardAggregate(boardId);
    const persistedTimer = getDatabase()
      .prepare("SELECT timer_json FROM boards WHERE id = ?")
      .get(boardId) as { timer_json: string } | undefined;

    assert.equal(aggregate?.board.timerState.status, "completed");
    assert.equal(aggregate?.board.timerState.remainingSeconds, 0);
    assert.equal(persistedTimer?.timer_json, storedTimerJson);
  });

  it("updates timer by action inside the repository", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;

    const started = repository.updateTimerByAction({
      boardId,
      action: "start",
      durationSeconds: 300,
    });

    assert.equal(started.board.timerState.status, "running");
    assert.equal(started.board.timerState.durationSeconds, 300);
    assert.equal(started.board.timerState.remainingSeconds, 300);
    assert.ok(started.board.timerState.startedAt);

    const paused = repository.updateTimerByAction({
      boardId,
      action: "pause",
    });

    assert.equal(paused.board.timerState.status, "paused");
    assert.equal(paused.board.timerState.startedAt, undefined);
    assert.ok(paused.board.timerState.pausedAt);

    const resumed = repository.updateTimerByAction({
      boardId,
      action: "resume",
    });

    assert.equal(resumed.board.timerState.status, "running");
    assert.ok(resumed.board.timerState.startedAt);
    assert.equal(resumed.board.timerState.pausedAt, undefined);

    const reset = repository.updateTimerByAction({
      boardId,
      action: "reset",
      durationSeconds: 900,
    });

    assert.deepEqual(reset.board.timerState, {
      durationSeconds: 900,
      remainingSeconds: 900,
      status: "idle",
    });

    const completed = repository.updateTimerByAction({
      boardId,
      action: "complete",
    });

    assert.equal(completed.board.timerState.status, "completed");
    assert.equal(completed.board.timerState.remainingSeconds, 0);
  });

  it("creates, renames and lists global music tracks", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createMusicTrack({
      title: "Focus flow",
      fileName: "focus-flow.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 1024,
    });

    assert.equal(created.title, "Focus flow");
    assert.equal(created.fileName, "focus-flow.mp3");
    assert.deepEqual(repository.listMusicTracks(), [created]);

    const renamed = repository.updateMusicTrackTitle({
      trackId: created.id,
      title: "Release retro focus",
    });

    assert.equal(renamed.title, "Release retro focus");
    assert.deepEqual(repository.listMusicTracks(), [renamed]);
  });

  it("updates board music state and rejects missing tracks", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const track = repository.createMusicTrack({
      title: "Brainstorm theme",
      fileName: "brainstorm.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 2048,
    });

    const playing = repository.updateMusicByAction({
      boardId: created.board.id,
      action: "play",
      trackId: track.id,
    });

    assert.equal(playing.board.musicState.status, "playing");
    assert.equal(playing.board.musicState.trackId, track.id);
    assert.ok(playing.board.musicState.startedAt);
    assert.deepEqual(playing.musicTracks, [track]);

    const stopped = repository.updateMusicByAction({
      boardId: created.board.id,
      action: "stop",
    });

    assert.deepEqual(stopped.board.musicState, { status: "stopped" });

    assert.throws(
      () =>
        repository.updateMusicByAction({
          boardId: created.board.id,
          action: "play",
          trackId: "missing_track",
        }),
      (error) =>
        error instanceof AppError &&
        error.status === 404 &&
        error.message === "Music track was not found.",
    );
  });

  it("stops music when the retro is completed", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const track = repository.createMusicTrack({
      title: "Outro",
      fileName: "outro.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 4096,
    });

    repository.updateMusicByAction({
      boardId: created.board.id,
      action: "play",
      trackId: track.id,
    });

    const completed = repository.completeBoard(created.board.id);

    assert.deepEqual(completed.board.musicState, { status: "stopped" });
    assert.equal(completed.board.status, "completed");
  });

  it("marks boards exported only after completed export records", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;

    repository.recordExport({
      boardId,
      format: "pdf",
      status: "started",
    });
    assert.equal(repository.getBoardAggregate(boardId)?.board.exported, false);

    repository.recordExport({
      boardId,
      format: "png",
      status: "failed",
      errorType: "Error",
    });
    assert.equal(repository.getBoardAggregate(boardId)?.board.exported, false);

    repository.recordExport({
      boardId,
      format: "pdf",
      status: "completed",
      durationMs: 120,
    });
    assert.equal(repository.getBoardAggregate(boardId)?.board.exported, true);
  });

  it("returns a safe not-found error when recording export for a missing board", () => {
    const repository = new SqliteRetroRepository();

    assert.throws(
      () =>
        repository.recordExport({
          boardId: "missing_board",
          format: "pdf",
          status: "completed",
        }),
      (error) =>
        error instanceof AppError &&
        error.status === 404 &&
        error.message === "Board was not found.",
    );
  });

  it("keeps completion idempotent for already completed boards", () => {
    const repository = new SqliteRetroRepository();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;
    const frozenUpdatedAt = "2000-01-01T00:00:00.000Z";
    const frozenCompletedAt = "2000-01-01T00:00:01.000Z";

    repository.completeBoard(boardId);
    getDatabase()
      .prepare(
        "UPDATE boards SET updated_at = ?, completed_at = ? WHERE id = ?",
      )
      .run(frozenUpdatedAt, frozenCompletedAt, boardId);

    const completedAgain = repository.completeBoard(boardId);

    assert.equal(completedAgain.board.status, "completed");
    assert.equal(completedAgain.board.updatedAt, frozenUpdatedAt);
    assert.equal(completedAgain.board.completedAt, frozenCompletedAt);
  });

  it("rejects content mutations after the retro is completed", () => {
    const repository = new SqliteRetroRepository();
    const cardText = encryptedValue();
    const created = repository.createBoard({ title: encryptedValue() });
    const boardId = created.board.id;
    const withCard = repository.createCard({
      boardId,
      column: "good",
      text: cardText,
    });
    const cardId = withCard.cards[0].id;
    const withForm = repository.upsertFeedbackForm(boardId);
    const formId = withForm.feedbackForm?.id ?? "";
    const track = repository.createMusicTrack({
      title: "Read-only track",
      fileName: "read-only.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 1024,
    });

    repository.completeBoard(boardId);

    const readOnlyOperations = [
      () =>
        repository.createCard({
          boardId,
          column: "bad",
          text: encryptedValue(),
        }),
      () =>
        repository.updateCard({
          boardId,
          cardId,
          text: encryptedValue(),
        }),
      () =>
        repository.moveCard({
          boardId,
          cardId,
          toColumn: "improvement",
        }),
      () => repository.deleteCard({ boardId, cardId }),
      () =>
        repository.updateTimerByAction({
          boardId,
          action: "start",
          durationSeconds: 60,
        }),
      () =>
        repository.updateMusicByAction({
          boardId,
          action: "play",
          trackId: track.id,
        }),
      () => repository.upsertFeedbackForm(boardId),
      () =>
        repository.createFeedbackResponse({
          boardId,
          formId,
          response: encryptedValue(),
        }),
    ];

    for (const operation of readOnlyOperations) {
      assert.throws(operation, isReadOnlyError);
    }

    const aggregate = repository.getBoardAggregate(boardId);
    assert.equal(aggregate?.cards.length, 1);
    assert.equal(aggregate?.cards[0].text, cardText);
    assert.equal(aggregate?.cards[0].column, "good");
    assert.equal(aggregate?.feedbackSubmissionsCount, 0);
    assert.equal(aggregate?.board.status, "completed");
  });
});

function isReadOnlyError(error: unknown) {
  return (
    error instanceof AppError &&
    error.status === 409 &&
    error.message === "Completed retro is read-only."
  );
}

function countWriteTransactions(callback: () => void) {
  const database = getDatabase();
  const originalExec = database.exec.bind(database);
  let transactionCount = 0;

  Object.defineProperty(database, "exec", {
    configurable: true,
    value: (sql: string) => {
      if (sql.trim().toUpperCase() === "BEGIN IMMEDIATE") {
        transactionCount += 1;
      }

      return originalExec(sql);
    },
  });

  try {
    callback();
  } finally {
    Object.defineProperty(database, "exec", {
      configurable: true,
      value: originalExec,
    });
  }

  return transactionCount;
}

let encryptedValueCounter = 0;

function encryptedValue() {
  encryptedValueCounter += 1;

  return JSON.stringify({
    v: 1,
    alg: "AES-GCM-256",
    iv: `iv_${encryptedValueCounter}`,
    ciphertext: `ciphertext_${encryptedValueCounter}`,
  });
}
