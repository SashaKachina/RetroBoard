import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  decryptStringWithBoardKey,
  encryptStringForStorage,
  encryptStringWithBoardKey,
  generateBoardKeyString,
} from "@/features/board/lib/e2ee";
import {
  parseEncryptedPayload,
  serializeEncryptedPayload,
} from "@/features/board/model/encryption";
import { AppError } from "@/shared/lib/errors";

describe("board E2EE helpers", () => {
  it("encrypts and decrypts sensitive strings without embedding plaintext", async () => {
    const key = await generateBoardKeyString();
    const plaintext = "Sensitive retro card";
    const payload = await encryptStringWithBoardKey(plaintext, key);
    const serialized = serializeEncryptedPayload(payload);

    assert.equal(serialized.includes(plaintext), false);
    assert.equal(await decryptStringWithBoardKey(serialized, key), plaintext);
  });

  it("stores serialized encrypted envelopes for SQLite", async () => {
    const key = await generateBoardKeyString();
    const stored = await encryptStringForStorage("Sensitive board title", key);
    const parsed = parseEncryptedPayload(stored);

    assert.equal(parsed.v, 1);
    assert.equal(parsed.alg, "AES-GCM-256");
    assert.equal(typeof parsed.iv, "string");
    assert.equal(typeof parsed.ciphertext, "string");
  });

  it("rejects invalid keys and legacy plaintext data", async () => {
    const key = await generateBoardKeyString();

    await assert.rejects(
      () => decryptStringWithBoardKey("Legacy plaintext", key),
      (error) =>
        error instanceof AppError &&
        error.message ===
          "Зашифрованные данные доски невозможно расшифровать этой ссылкой.",
    );

    const encrypted = await encryptStringForStorage("x", key);

    await assert.rejects(
      () => decryptStringWithBoardKey(encrypted, "bad-key"),
      (error) =>
        error instanceof AppError &&
        error.message ===
          "Зашифрованные данные доски невозможно расшифровать этой ссылкой.",
    );
  });
});
