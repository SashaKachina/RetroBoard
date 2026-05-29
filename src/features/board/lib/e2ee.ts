"use client";

import {
  ENCRYPTED_PAYLOAD_ALGORITHM,
  ENCRYPTED_PAYLOAD_VERSION,
  parseEncryptedPayload,
  serializeEncryptedPayload,
  type EncryptedPayload,
} from "@/features/board/model/encryption";
import type { BoardAggregate, RetroCard } from "@/features/board/model/types";
import { AppError } from "@/shared/lib/errors";

const AES_GCM_IV_BYTES = 12;
const AES_GCM_KEY_BYTES = 32;
const BOARD_KEY_HASH_PARAM = "key";

export async function generateBoardKeyString() {
  const bytes = new Uint8Array(AES_GCM_KEY_BYTES);
  getCrypto().getRandomValues(bytes);
  return encodeBase64Url(bytes);
}

export function buildBoardKeyHash(keyString: string) {
  return `#${BOARD_KEY_HASH_PARAM}=${encodeURIComponent(keyString)}`;
}

function readBoardKeyFromLocation() {
  if (typeof window === "undefined") {
    return null;
  }

  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const params = new URLSearchParams(hash);

  return params.get(BOARD_KEY_HASH_PARAM);
}

export function requireBoardKeyFromLocation() {
  const key = readBoardKeyFromLocation();

  if (!key) {
    throw new AppError(
      "Encryption key is missing. Open the board from its private link.",
      400,
      "board",
    );
  }

  return key;
}

export async function encryptStringWithBoardKey(
  value: string,
  keyString: string,
) {
  const key = await importBoardCryptoKey(keyString, ["encrypt"]);
  const iv = new Uint8Array(AES_GCM_IV_BYTES);
  getCrypto().getRandomValues(iv);

  const encrypted = await getCrypto().subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    key,
    new TextEncoder().encode(value),
  );

  return {
    v: ENCRYPTED_PAYLOAD_VERSION,
    alg: ENCRYPTED_PAYLOAD_ALGORITHM,
    iv: encodeBase64Url(iv),
    ciphertext: encodeBase64Url(new Uint8Array(encrypted)),
  } satisfies EncryptedPayload;
}

export async function decryptStringWithBoardKey(
  value: string,
  keyString: string,
) {
  try {
    const payload = parseEncryptedPayload(value);
    const key = await importBoardCryptoKey(keyString, ["decrypt"]);
    const decrypted = await getCrypto().subtle.decrypt(
      {
        name: "AES-GCM",
        iv: decodeBase64Url(payload.iv),
      },
      key,
      decodeBase64Url(payload.ciphertext),
    );

    return new TextDecoder().decode(decrypted);
  } catch {
    throw new AppError(
      "Encrypted board data could not be opened with this link.",
      400,
      "board",
    );
  }
}

export async function decryptBoardAggregate(
  aggregate: BoardAggregate,
  keyString: string,
): Promise<BoardAggregate> {
  const cards = await Promise.all(
    aggregate.cards.map((card) => decryptCard(card, keyString)),
  );

  return {
    ...aggregate,
    board: {
      ...aggregate.board,
      title: await decryptStringWithBoardKey(aggregate.board.title, keyString),
    },
    cards,
  };
}

export async function decryptCard(
  card: RetroCard,
  keyString: string,
): Promise<RetroCard> {
  return {
    ...card,
    text: await decryptStringWithBoardKey(card.text, keyString),
    authorName: card.authorName
      ? await decryptStringWithBoardKey(card.authorName, keyString)
      : undefined,
  };
}

export async function encryptStringForStorage(
  value: string,
  keyString: string,
) {
  return serializeEncryptedPayload(
    await encryptStringWithBoardKey(value, keyString),
  );
}

function assertValidBoardKeyString(keyString: string) {
  const bytes = decodeBase64Url(keyString);

  if (bytes.byteLength !== AES_GCM_KEY_BYTES) {
    throw new AppError(
      "Encryption key is invalid. Open the board from its private link.",
      400,
      "board",
    );
  }
}

function getCrypto() {
  if (!globalThis.crypto?.subtle) {
    throw new AppError("Web Crypto is not available.", 500, "board");
  }

  return globalThis.crypto;
}

async function importBoardCryptoKey(keyString: string, usages: KeyUsage[]) {
  assertValidBoardKeyString(keyString);

  return getCrypto().subtle.importKey(
    "raw",
    decodeBase64Url(keyString),
    "AES-GCM",
    false,
    usages,
  );
}

function encodeBase64Url(bytes: Uint8Array) {
  const base64 = encodeBase64(bytes);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function decodeBase64Url(value: string) {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) {
    throw new Error("Invalid base64url value.");
  }

  const padded = value.padEnd(
    value.length + ((4 - (value.length % 4)) % 4),
    "=",
  );
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");

  return decodeBase64(base64);
}

function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  if (typeof btoa === "function") {
    return btoa(binary);
  }

  return Buffer.from(binary, "binary").toString("base64");
}

function decodeBase64(value: string) {
  const binary =
    typeof atob === "function"
      ? atob(value)
      : Buffer.from(value, "base64").toString("binary");
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}
