import { messages } from "@/shared/messages";

export type ErrorArea =
  | "admin"
  | "board"
  | "timer"
  | "music"
  | "export"
  | "storage"
  | "unknown";

type SafeError = {
  area: ErrorArea;
  errorType: string;
  safeMessage: string;
};

const DEFAULT_SAFE_MESSAGE = messages.errors.generic;

export function normalizeError(
  error: unknown,
  area: ErrorArea = "unknown",
): SafeError {
  if (error instanceof Error) {
    return {
      area,
      errorType: error.name || "Error",
      safeMessage: sanitizeErrorMessage(error.message),
    };
  }

  if (typeof error === "string") {
    return {
      area,
      errorType: "Error",
      safeMessage: sanitizeErrorMessage(error),
    };
  }

  return {
    area,
    errorType: "UnknownError",
    safeMessage: DEFAULT_SAFE_MESSAGE,
  };
}

function sanitizeErrorMessage(message: string) {
  const compact = message.replace(/\s+/g, " ").trim();

  if (!compact) {
    return DEFAULT_SAFE_MESSAGE;
  }

  return compact
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu, "[redacted-email]")
    .replace(/(token|secret|password|key)=([^&\s]+)/giu, "$1=[redacted]")
    .slice(0, 180);
}

export class AppError extends Error {
  public readonly status: number;
  public readonly area: ErrorArea;

  constructor(message: string, status = 500, area: ErrorArea = "unknown") {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.area = area;
  }
}
