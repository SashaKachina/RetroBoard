import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, normalizeError } from "@/shared/lib/errors";
import { messages } from "@/shared/messages";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          type: "ValidationError",
          message: messages.errors.validation,
        },
      },
      { status: 400 },
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          type: error.name,
          message: error.message,
          area: error.area,
        },
      },
      { status: error.status },
    );
  }

  const normalized = normalizeError(error);

  return NextResponse.json(
    {
      error: {
        type: normalized.errorType,
        message: normalized.safeMessage,
      },
    },
    { status: 500 },
  );
}
