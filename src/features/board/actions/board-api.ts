"use client";

import type {
  BoardAggregate,
  BoardColumn,
  ExportFormat,
  ExportStatus,
  ParticipantRole,
  TimerAction,
} from "@/features/board/model/types";
import type { MusicActionInput } from "@/features/music/model/schemas";
import {
  decryptBoardAggregate,
  decryptCard,
  encryptStringWithBoardKey,
  generateBoardKeyString,
  requireBoardKeyFromLocation,
} from "@/features/board/lib/e2ee";
import {
  plaintextBoardTitleSchema,
  plaintextCardAuthorNameSchema,
  plaintextCardTextSchema,
  plaintextFeedbackResponseSchema,
} from "@/features/board/model/schemas";
import { apiRequest } from "@/shared/lib/api";
import { AppError, type ErrorArea } from "@/shared/lib/errors";

type CardMutationResult = {
  aggregate: BoardAggregate;
  previousCard?: BoardAggregate["cards"][number];
  updatedCard?: BoardAggregate["cards"][number];
  movedCard?: BoardAggregate["cards"][number];
  deletedCard?: BoardAggregate["cards"][number];
};

export async function createBoard(input: { title?: string; date?: string }) {
  const key = await generateBoardKeyString();
  const title = parsePlaintext(
    plaintextBoardTitleSchema,
    input.title ?? "QA Retro",
    "board",
  );
  const aggregate = await apiRequest<BoardAggregate>("/api/boards", {
    method: "POST",
    body: JSON.stringify({
      title: await encryptStringWithBoardKey(title, key),
      date: input.date,
    }),
  });

  return {
    aggregate: await decryptBoardAggregate(aggregate, key),
    key,
  };
}

export async function fetchBoard(
  boardId: string,
  role: ParticipantRole = "unknown",
) {
  const key = requireBoardKeyFromLocation();
  const aggregate = await apiRequest<BoardAggregate>(
    `/api/boards/${boardId}?role=${role}`,
    {
      cache: "no-store",
    },
  );

  return decryptBoardAggregate(aggregate, key);
}

export async function completeBoard(boardId: string) {
  const key = requireBoardKeyFromLocation();
  const aggregate = await apiRequest<BoardAggregate>(`/api/boards/${boardId}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "completed" }),
  });

  return decryptBoardAggregate(aggregate, key);
}

export async function createCard(input: {
  boardId: string;
  column: BoardColumn;
  text: string;
  authorName?: string;
}) {
  const key = requireBoardKeyFromLocation();
  const text = parsePlaintext(plaintextCardTextSchema, input.text, "board");
  const authorName =
    input.authorName === undefined
      ? undefined
      : parsePlaintext(
          plaintextCardAuthorNameSchema,
          input.authorName,
          "board",
        );
  const aggregate = await apiRequest<BoardAggregate>(
    `/api/boards/${input.boardId}/cards`,
    {
      method: "POST",
      body: JSON.stringify({
        column: input.column,
        text: await encryptStringWithBoardKey(text, key),
        authorName: authorName
          ? await encryptStringWithBoardKey(authorName, key)
          : undefined,
      }),
    },
  );

  return decryptBoardAggregate(aggregate, key);
}

export async function updateCard(input: {
  boardId: string;
  cardId: string;
  text: string;
  authorName?: string;
}) {
  const key = requireBoardKeyFromLocation();
  const text = parsePlaintext(plaintextCardTextSchema, input.text, "board");
  const authorName =
    input.authorName === undefined
      ? undefined
      : parsePlaintext(
          plaintextCardAuthorNameSchema,
          input.authorName,
          "board",
        );
  const result = await apiRequest<CardMutationResult>(
    `/api/boards/${input.boardId}/cards`,
    {
      method: "PATCH",
      body: JSON.stringify({
        cardId: input.cardId,
        text: await encryptStringWithBoardKey(text, key),
        authorName:
          authorName === undefined
            ? undefined
            : authorName
              ? await encryptStringWithBoardKey(authorName, key)
              : null,
      }),
    },
  );

  return decryptCardMutationResult(result, key);
}

export async function moveCard(input: {
  boardId: string;
  cardId: string;
  toColumn: BoardColumn;
}) {
  const key = requireBoardKeyFromLocation();
  const result = await apiRequest<CardMutationResult>(
    `/api/boards/${input.boardId}/cards`,
    {
      method: "PATCH",
      body: JSON.stringify({
        cardId: input.cardId,
        toColumn: input.toColumn,
      }),
    },
  );

  return decryptCardMutationResult(result, key);
}

export async function deleteCard(input: { boardId: string; cardId: string }) {
  const key = requireBoardKeyFromLocation();
  const result = await apiRequest<CardMutationResult>(
    `/api/boards/${input.boardId}/cards`,
    {
      method: "DELETE",
      body: JSON.stringify({ cardId: input.cardId }),
    },
  );

  return decryptCardMutationResult(result, key);
}

export async function updateTimer(input: {
  boardId: string;
  action: TimerAction;
  durationSeconds?: number;
}) {
  const key = requireBoardKeyFromLocation();
  const aggregate = await apiRequest<BoardAggregate>(
    `/api/boards/${input.boardId}/timer`,
    {
      method: "PATCH",
      body: JSON.stringify({
        action: input.action,
        durationSeconds: input.durationSeconds,
      }),
    },
  );

  return decryptBoardAggregate(aggregate, key);
}

export async function updateMusic(
  input: { boardId: string } & MusicActionInput,
) {
  const key = requireBoardKeyFromLocation();
  const aggregate = await apiRequest<BoardAggregate>(
    `/api/boards/${input.boardId}/music`,
    {
      method: "PATCH",
      body: JSON.stringify(
        input.action === "play"
          ? {
              action: input.action,
              trackId: input.trackId,
            }
          : {
              action: input.action,
            },
      ),
    },
  );

  return decryptBoardAggregate(aggregate, key);
}

export async function createFeedbackForm(boardId: string) {
  const key = requireBoardKeyFromLocation();
  const aggregate = await apiRequest<BoardAggregate>(
    `/api/boards/${boardId}/feedback-form`,
    {
      method: "POST",
      body: JSON.stringify({}),
    },
  );

  return decryptBoardAggregate(aggregate, key);
}

export async function submitFeedbackResponse(input: {
  boardId: string;
  formId: string;
  answers: {
    useful?: string;
    uncomfortable?: string;
    problems?: string;
    improvements?: string;
  };
  rating?: number;
}) {
  const key = requireBoardKeyFromLocation();
  const response = parsePlaintext(
    plaintextFeedbackResponseSchema,
    {
      answers: input.answers,
      rating: input.rating,
    },
    "feedback_form",
  );

  return decryptBoardAggregate(
    await apiRequest<BoardAggregate>(
      `/api/boards/${input.boardId}/feedback/responses`,
      {
        method: "POST",
        body: JSON.stringify({
          formId: input.formId,
          response: await encryptStringWithBoardKey(
            JSON.stringify(response),
            key,
          ),
        }),
      },
    ),
    key,
  );
}

export async function recordExportResult(input: {
  boardId: string;
  format: ExportFormat;
  status: ExportStatus;
  durationMs?: number;
  errorType?: string;
}) {
  return apiRequest<{ ok: true }>(`/api/boards/${input.boardId}/exports`, {
    method: "POST",
    body: JSON.stringify({
      format: input.format,
      status: input.status,
      durationMs: input.durationMs,
      errorType: input.errorType,
    }),
  });
}

async function decryptCardMutationResult(
  result: CardMutationResult,
  key: string,
): Promise<CardMutationResult> {
  return {
    aggregate: await decryptBoardAggregate(result.aggregate, key),
    previousCard: result.previousCard
      ? await decryptCard(result.previousCard, key)
      : undefined,
    updatedCard: result.updatedCard
      ? await decryptCard(result.updatedCard, key)
      : undefined,
    movedCard: result.movedCard
      ? await decryptCard(result.movedCard, key)
      : undefined,
    deletedCard: result.deletedCard
      ? await decryptCard(result.deletedCard, key)
      : undefined,
  };
}

function parsePlaintext<T>(
  schema: {
    safeParse: (
      value: unknown,
    ) => { success: true; data: T } | { success: false };
  },
  value: unknown,
  area: ErrorArea,
) {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new AppError("Please check the entered data.", 400, area);
  }

  return result.data;
}
