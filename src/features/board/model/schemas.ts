import { z } from "zod";
import {
  ENCRYPTED_PAYLOAD_ALGORITHM,
  ENCRYPTED_PAYLOAD_VERSION,
  serializeEncryptedPayload,
} from "@/features/board/model/encryption";
import { BOARD_COLUMNS } from "@/features/board/model/types";

export const boardRoleSchema = z.enum([
  "facilitator",
  "participant",
  "unknown",
]);

const cardIdSchema = z.string().min(1);
const timerDurationSchema = z.number().int().min(60).max(7200);
const encryptedBase64UrlSchema = z
  .string()
  .min(1)
  .max(20000)
  .regex(/^[A-Za-z0-9_-]+$/u);

export const plaintextBoardTitleSchema = z.string().trim().min(1).max(120);
export const plaintextCardTextSchema = z.string().trim().min(1).max(2000);
export const plaintextCardAuthorNameSchema = z.string().trim().max(80);
export const plaintextFeedbackResponseSchema = z.strictObject({
  answers: z.strictObject({
    useful: z.string().trim().max(3000).optional(),
    uncomfortable: z.string().trim().max(3000).optional(),
    problems: z.string().trim().max(3000).optional(),
    improvements: z.string().trim().max(3000).optional(),
  }),
  rating: z.number().int().min(1).max(5).optional(),
});

const encryptedPayloadSchema = z
  .strictObject({
    v: z.literal(ENCRYPTED_PAYLOAD_VERSION),
    alg: z.literal(ENCRYPTED_PAYLOAD_ALGORITHM),
    iv: encryptedBase64UrlSchema,
    ciphertext: encryptedBase64UrlSchema,
  })
  .transform(serializeEncryptedPayload);

export const createBoardSchema = z.strictObject({
  title: encryptedPayloadSchema,
  date: z.string().datetime().optional(),
});

export const createCardSchema = z.strictObject({
  column: z.enum(BOARD_COLUMNS),
  text: encryptedPayloadSchema,
  authorName: encryptedPayloadSchema.optional(),
});

export const cardPatchSchema = z.union([
  z.strictObject({
    cardId: cardIdSchema,
    text: encryptedPayloadSchema,
    authorName: encryptedPayloadSchema.nullish(),
  }),
  z.strictObject({
    cardId: cardIdSchema,
    toColumn: z.enum(BOARD_COLUMNS),
  }),
]);

export const deleteCardSchema = z.strictObject({
  cardId: cardIdSchema,
});

export const timerActionSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("start"),
    durationSeconds: timerDurationSchema,
  }),
  z.strictObject({
    action: z.literal("pause"),
  }),
  z.strictObject({
    action: z.literal("resume"),
  }),
  z.strictObject({
    action: z.literal("reset"),
    durationSeconds: timerDurationSchema,
  }),
  z.strictObject({
    action: z.literal("complete"),
  }),
]);

export const feedbackResponseSchema = z.strictObject({
  formId: z.string().min(1),
  response: encryptedPayloadSchema,
});

export const boardStatusSchema = z.strictObject({
  status: z.literal("completed"),
});

export const exportResultSchema = z.strictObject({
  format: z.enum(["pdf", "png"]),
  status: z.enum(["started", "completed", "failed"]),
  durationMs: z.number().int().nonnegative().optional(),
  errorType: z.string().trim().max(80).optional(),
});
