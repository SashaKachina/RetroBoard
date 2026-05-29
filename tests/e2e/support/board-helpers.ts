import {
  expect,
  type APIRequestContext,
  type Page,
  type Playwright,
} from "@playwright/test";
import { webcrypto } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type BoardColumn = "good" | "bad" | "improvement";

type EncryptedPayload = {
  v: 1;
  alg: "AES-GCM-256";
  iv: string;
  ciphertext: string;
};

export type TestBoardAggregate = {
  board: {
    id: string;
    title: string;
    status: "active" | "completed";
    exported: boolean;
    timerState: {
      durationSeconds: number;
      remainingSeconds: number;
      status: "idle" | "running" | "paused" | "completed";
    };
    musicState:
      | {
          status: "stopped";
        }
      | {
          status: "playing";
          trackId: string;
          startedAt: string;
        };
  };
  musicTracks: Array<{
    id: string;
    title: string;
    fileName: string;
    mimeType: "audio/mpeg";
    sizeBytes: number;
  }>;
  cards: Array<{
    id: string;
    column: BoardColumn;
    text: string;
    authorName?: string;
  }>;
  participantsCount: number;
};

const boardKeys = new Map<string, string>();

export async function createBoardViaApi(
  request: APIRequestContext,
  title = `QA Retro Autotest ${Date.now()}`,
) {
  const key = createBoardKey();
  const response = await request.post("/api/boards", {
    data: {
      title: await encryptString(title, key),
      date: "2026-05-13T10:00:00.000Z",
    },
  });

  expect(response.status()).toBe(201);
  const aggregate = (await response.json()) as TestBoardAggregate;
  boardKeys.set(aggregate.board.id, key);

  return aggregate;
}

export async function getBoardViaApi(
  request: APIRequestContext,
  boardId: string,
  role: "facilitator" | "participant" | "unknown" = "unknown",
) {
  const response = await request.get(`/api/boards/${boardId}?role=${role}`);

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as TestBoardAggregate;
}

export async function openBoard(
  page: Page,
  boardId: string,
  role: "facilitator" | "participant" = "facilitator",
) {
  await page.goto(`/board/${boardId}?role=${role}${getBoardKeyHash(boardId)}`);
  await expect(page.getByTestId("board-status")).toBeVisible();
}

export async function createCardViaApi(
  request: APIRequestContext,
  boardId: string,
  input: {
    column: BoardColumn;
    text: string;
    authorName?: string;
  },
) {
  const key = requireStoredBoardKey(boardId);
  const response = await request.post(`/api/boards/${boardId}/cards`, {
    data: {
      column: input.column,
      text: await encryptString(input.text, key),
      authorName: input.authorName
        ? await encryptString(input.authorName, key)
        : undefined,
    },
  });

  expect(response.status()).toBe(201);
  return (await response.json()) as TestBoardAggregate;
}

export async function encryptedCardPayload(
  boardId: string,
  input: {
    column: BoardColumn;
    text: string;
    authorName?: string;
  },
) {
  const key = requireStoredBoardKey(boardId);

  return {
    column: input.column,
    text: await encryptString(input.text, key),
    authorName: input.authorName
      ? await encryptString(input.authorName, key)
      : undefined,
  };
}

export async function encryptedPayloadForTest(value = "Autotest payload") {
  return encryptString(value, createBoardKey());
}

export function getBoardKeyHash(boardId: string) {
  return `#key=${encodeURIComponent(requireStoredBoardKey(boardId))}`;
}

export function createValidBoardKeyHash() {
  return `#key=${encodeURIComponent(createBoardKey())}`;
}

export function column(page: Page, boardColumn: BoardColumn) {
  return page.getByTestId(`retro-column-${boardColumn}`);
}

export async function createParticipantRequestContext(
  playwright: Playwright,
  baseURL: string,
) {
  return playwright.request.newContext({ baseURL });
}

export async function joinBoardAsParticipant(
  participantRequest: APIRequestContext,
  boardId: string,
) {
  const response = await participantRequest.get(
    `/api/boards/${boardId}?role=participant`,
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as TestBoardAggregate;
}

export async function createCardAsParticipant(
  participantRequest: APIRequestContext,
  boardId: string,
  input: {
    column: BoardColumn;
    text: string;
    authorName?: string;
  },
) {
  return createCardViaApi(participantRequest, boardId, input);
}

export async function updateCardAsParticipant(
  participantRequest: APIRequestContext,
  boardId: string,
  input: {
    cardId: string;
    text: string;
    authorName?: string;
  },
) {
  const key = requireStoredBoardKey(boardId);
  const response = await participantRequest.patch(
    `/api/boards/${boardId}/cards`,
    {
      data: {
        cardId: input.cardId,
        text: await encryptString(input.text, key),
        authorName:
          input.authorName === undefined
            ? undefined
            : input.authorName
              ? await encryptString(input.authorName, key)
              : null,
      },
    },
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as {
    aggregate: TestBoardAggregate;
  };
}

export async function moveCardAsParticipant(
  participantRequest: APIRequestContext,
  boardId: string,
  input: {
    cardId: string;
    toColumn: BoardColumn;
  },
) {
  const response = await participantRequest.patch(
    `/api/boards/${boardId}/cards`,
    {
      data: {
        cardId: input.cardId,
        toColumn: input.toColumn,
      },
    },
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as {
    aggregate: TestBoardAggregate;
  };
}

export async function deleteCardAsParticipant(
  participantRequest: APIRequestContext,
  boardId: string,
  cardId: string,
) {
  const response = await participantRequest.delete(
    `/api/boards/${boardId}/cards`,
    {
      data: { cardId },
    },
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as {
    aggregate: TestBoardAggregate;
  };
}

export async function expectCreateCardRejected(
  participantRequest: APIRequestContext,
  boardId: string,
  expectedMessage = "Завершённое ретро доступно только для чтения.",
) {
  const key = requireStoredBoardKey(boardId);
  const response = await participantRequest.post(
    `/api/boards/${boardId}/cards`,
    {
      data: {
        column: "good",
        text: await encryptString("Blocked after completion", key),
      },
    },
  );

  expect(response.status()).toBe(409);
  const body = (await response.json()) as {
    error?: { message?: string };
  };
  expect(body.error?.message).toBe(expectedMessage);
}

export async function disposeParticipantContexts(
  contexts: APIRequestContext[],
) {
  await Promise.all(contexts.map((context) => context.dispose()));
}

export async function addCard(
  page: Page,
  boardColumn: BoardColumn,
  text: string,
  authorName?: string,
) {
  const targetColumn = column(page, boardColumn);

  await targetColumn.getByTestId(`new-card-text-${boardColumn}`).fill(text);

  if (authorName) {
    await targetColumn
      .getByTestId(`new-card-author-${boardColumn}`)
      .fill(authorName);
  }

  await targetColumn.getByTestId(`add-card-${boardColumn}`).click();
  await expect(targetColumn.getByText(text)).toBeVisible();
}

export function createMusicTrackViaDb(title: string) {
  const now = new Date().toISOString();
  const id = `music_e2e_${Date.now()}`;
  const fileName = `${id}.mp3`;
  const musicDir = join(process.cwd(), "data", "e2e", "music");
  const dbPath = join(process.cwd(), "data", "e2e", "retro-board.e2e.sqlite");
  const fileBytes = Buffer.from(
    "ID3\u0003\u0000\u0000\u0000\u0000\u0000\u0000",
    "binary",
  );

  mkdirSync(musicDir, { recursive: true });
  writeFileSync(join(musicDir, fileName), fileBytes);

  const db = new DatabaseSync(dbPath);

  try {
    db.prepare(
      `INSERT INTO music_tracks (
        id, title, file_name, mime_type, size_bytes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, title, fileName, "audio/mpeg", fileBytes.byteLength, now, now);
  } finally {
    db.close();
  }

  return {
    id,
    title,
  };
}

function requireStoredBoardKey(boardId: string) {
  const key = boardKeys.get(boardId);

  if (!key) {
    throw new Error(`No encryption key registered for ${boardId}`);
  }

  return key;
}

function createBoardKey() {
  const bytes = new Uint8Array(32);
  webcrypto.getRandomValues(bytes);

  return encodeBase64Url(bytes);
}

async function encryptString(value: string, keyString: string) {
  const iv = new Uint8Array(12);
  webcrypto.getRandomValues(iv);
  const key = await webcrypto.subtle.importKey(
    "raw",
    decodeBase64Url(keyString),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const encrypted = await webcrypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    key,
    new TextEncoder().encode(value),
  );

  return {
    v: 1,
    alg: "AES-GCM-256",
    iv: encodeBase64Url(iv),
    ciphertext: encodeBase64Url(new Uint8Array(encrypted)),
  } satisfies EncryptedPayload;
}

function encodeBase64Url(bytes: Uint8Array) {
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/u, "");
}

function decodeBase64Url(value: string) {
  const padded = value.padEnd(
    value.length + ((4 - (value.length % 4)) % 4),
    "=",
  );
  return Buffer.from(padded.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}
