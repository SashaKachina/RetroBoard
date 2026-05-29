import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  boardRoleSchema,
  boardStatusSchema,
  cardPatchSchema,
  createBoardSchema,
  createCardSchema,
  deleteCardSchema,
  exportResultSchema,
  feedbackResponseSchema,
  plaintextBoardTitleSchema,
  plaintextCardTextSchema,
  plaintextFeedbackResponseSchema,
  timerActionSchema,
} from "@/features/board/model/schemas";
import {
  musicActionSchema,
  musicTrackTitleSchema,
  validateMusicUploadFile,
} from "@/features/music/model/schemas";

describe("board API schemas", () => {
  it("validates encrypted board creation metadata", () => {
    const title = encryptedPayload("title");

    assert.deepEqual(
      createBoardSchema.parse({
        title,
        date: "2026-05-13T10:00:00.000Z",
      }),
      {
        title: JSON.stringify(title),
        date: "2026-05-13T10:00:00.000Z",
      },
    );
    assert.equal(createBoardSchema.safeParse({ title: "" }).success, false);
    assert.equal(
      createBoardSchema.safeParse({ title: "Release retro" }).success,
      false,
    );
    assert.equal(
      createBoardSchema.safeParse({
        title,
        date: "2026-05-13",
      }).success,
      false,
    );
    assert.equal(
      createBoardSchema.safeParse({ title, workspaceId: "x" }).success,
      false,
    );
  });

  it("keeps plaintext validation on the client side", () => {
    assert.equal(
      plaintextBoardTitleSchema.parse("  Release retro  "),
      "Release retro",
    );
    assert.equal(plaintextBoardTitleSchema.safeParse("").success, false);
    assert.equal(
      plaintextBoardTitleSchema.safeParse("x".repeat(121)).success,
      false,
    );
    assert.equal(
      plaintextCardTextSchema.parse("  Keep this practice  "),
      "Keep this practice",
    );
    assert.equal(
      plaintextFeedbackResponseSchema.safeParse({
        answers: {
          useful: "x".repeat(3001),
        },
      }).success,
      false,
    );
  });

  it("validates roles and board status transitions", () => {
    assert.equal(boardRoleSchema.parse("facilitator"), "facilitator");
    assert.equal(boardRoleSchema.safeParse("admin").success, false);
    assert.deepEqual(boardStatusSchema.parse({ status: "completed" }), {
      status: "completed",
    });
    assert.equal(
      boardStatusSchema.safeParse({ status: "active" }).success,
      false,
    );
  });

  it("validates encrypted card create, update and delete payloads", () => {
    const cardText = encryptedPayload("card");
    const authorName = encryptedPayload("author");

    assert.deepEqual(
      createCardSchema.parse({
        column: "good",
        text: cardText,
        authorName,
      }),
      {
        column: "good",
        text: JSON.stringify(cardText),
        authorName: JSON.stringify(authorName),
      },
    );
    assert.equal(
      createCardSchema.safeParse({ column: "risk", text: "x" }).success,
      false,
    );
    assert.equal(
      createCardSchema.safeParse({ column: "good", text: "plaintext" }).success,
      false,
    );
    assert.equal(
      createCardSchema.safeParse({
        column: "good",
        text: cardText,
        authorName: "plaintext",
      }).success,
      false,
    );
    assert.deepEqual(
      cardPatchSchema.parse({
        cardId: "card_1",
        text: cardText,
        authorName: null,
      }),
      {
        cardId: "card_1",
        text: JSON.stringify(cardText),
        authorName: null,
      },
    );
    assert.equal(
      cardPatchSchema.safeParse({
        cardId: "card_1",
        toColumn: "improvement",
      }).success,
      true,
    );
    assert.equal(
      cardPatchSchema.safeParse({ cardId: "", text: cardText }).success,
      false,
    );
    assert.equal(
      cardPatchSchema.safeParse({ cardId: "card_1" }).success,
      false,
    );
    assert.equal(
      cardPatchSchema.safeParse({ cardId: "card_1", authorName: "QA" }).success,
      false,
    );
    assert.equal(
      cardPatchSchema.safeParse({
        cardId: "card_1",
        text: cardText,
        toColumn: "bad",
      }).success,
      false,
    );
    assert.equal(
      deleteCardSchema.safeParse({ cardId: "card_1" }).success,
      true,
    );
    assert.equal(
      deleteCardSchema.safeParse({ cardId: "card_1", force: true }).success,
      false,
    );
  });

  it("validates timer action contracts and duration bounds", () => {
    assert.deepEqual(
      timerActionSchema.parse({ action: "start", durationSeconds: 60 }),
      { action: "start", durationSeconds: 60 },
    );
    assert.deepEqual(
      timerActionSchema.parse({ action: "reset", durationSeconds: 7200 }),
      { action: "reset", durationSeconds: 7200 },
    );
    assert.equal(
      timerActionSchema.safeParse({ action: "pause" }).success,
      true,
    );
    assert.equal(
      timerActionSchema.safeParse({ action: "start", durationSeconds: 59 })
        .success,
      false,
    );
    assert.equal(
      timerActionSchema.safeParse({ action: "reset", durationSeconds: 7201 })
        .success,
      false,
    );
    assert.equal(
      timerActionSchema.safeParse({ action: "resume", durationSeconds: 60 })
        .success,
      false,
    );
    assert.equal(
      timerActionSchema.safeParse({ action: "pause", durationSeconds: 60 })
        .success,
      false,
    );
    assert.equal(
      timerActionSchema.safeParse({ action: "complete", reason: "done" })
        .success,
      false,
    );
  });

  it("validates music titles, uploads and board music actions", () => {
    const validFile = new File(["mp3"], "theme.mp3", {
      type: "audio/mpeg",
    });
    const wrongType = new File(["mp3"], "theme.mp3", {
      type: "audio/wav",
    });
    const wrongExtension = new File(["mp3"], "theme.wav", {
      type: "audio/mpeg",
    });

    assert.equal(musicTrackTitleSchema.parse("  Focus  "), "Focus");
    assert.equal(musicTrackTitleSchema.safeParse("").success, false);
    assert.equal(
      musicTrackTitleSchema.safeParse("x".repeat(81)).success,
      false,
    );
    assert.equal(validateMusicUploadFile(validFile), true);
    assert.equal(validateMusicUploadFile(wrongType), false);
    assert.equal(validateMusicUploadFile(wrongExtension), false);
    assert.deepEqual(
      musicActionSchema.parse({ action: "play", trackId: "music_1" }),
      { action: "play", trackId: "music_1" },
    );
    assert.deepEqual(musicActionSchema.parse({ action: "stop" }), {
      action: "stop",
    });
    assert.equal(
      musicActionSchema.safeParse({ action: "play", trackId: "" }).success,
      false,
    );
    assert.equal(
      musicActionSchema.safeParse({ action: "stop", trackId: "music_1" })
        .success,
      false,
    );
  });

  it("validates encrypted feedback response payload", () => {
    const response = encryptedPayload("feedback");

    assert.deepEqual(
      feedbackResponseSchema.parse({
        formId: "form_1",
        response,
      }),
      {
        formId: "form_1",
        response: JSON.stringify(response),
      },
    );
    assert.equal(
      feedbackResponseSchema.safeParse({
        formId: "",
        response,
      }).success,
      false,
    );
    assert.equal(
      feedbackResponseSchema.safeParse({
        formId: "form_1",
        answers: {},
      }).success,
      false,
    );
    assert.equal(
      feedbackResponseSchema.safeParse({
        formId: "form_1",
        response: "plaintext",
      }).success,
      false,
    );
  });

  it("validates export result format and safe metadata", () => {
    assert.deepEqual(
      exportResultSchema.parse({
        format: "pdf",
        status: "completed",
        durationMs: 100,
        errorType: "Timeout",
      }),
      {
        format: "pdf",
        status: "completed",
        durationMs: 100,
        errorType: "Timeout",
      },
    );
    assert.equal(
      exportResultSchema.safeParse({ format: "csv", status: "completed" })
        .success,
      false,
    );
    assert.equal(
      exportResultSchema.safeParse({ format: "png", status: "cancelled" })
        .success,
      false,
    );
    assert.equal(
      exportResultSchema.safeParse({
        format: "png",
        status: "failed",
        durationMs: -1,
      }).success,
      false,
    );
    assert.equal(
      exportResultSchema.safeParse({
        format: "png",
        status: "failed",
        errorType: "x".repeat(81),
      }).success,
      false,
    );
  });
});

function encryptedPayload(label: string) {
  return {
    v: 1,
    alg: "AES-GCM-256",
    iv: `${label}_iv`,
    ciphertext: `${label}_ciphertext`,
  } as const;
}
