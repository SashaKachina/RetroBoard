import { AppError, normalizeError } from "@/shared/lib/errors";
import {
  API_UNAVAILABLE_MESSAGE,
  isNetworkFetchFailure,
} from "@/shared/lib/network-error";
import { messages } from "@/shared/messages";

type ApiErrorResponse = {
  error?: {
    message?: string;
    type?: string;
  };
};

type HealthResponse = {
  ok: boolean;
  service: string;
};

export async function checkApiReachable(): Promise<boolean> {
  try {
    const health = await apiRequest<HealthResponse>("/api/health", {
      method: "GET",
      cache: "no-store",
    });

    return health.ok === true && health.service === "qa-retro-board";
  } catch {
    return false;
  }
}

export async function apiRequest<TResponse>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<TResponse> {
  const headers = new Headers(init?.headers);
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;

  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(input, {
      ...init,
      headers,
    });
  } catch (error) {
    if (isNetworkFetchFailure(error)) {
      throw new AppError(API_UNAVAILABLE_MESSAGE, 503);
    }

    throw error;
  }

  if (!response.ok) {
    let safeMessage: string = messages.errors.requestFailed;

    try {
      const body = (await response.json()) as ApiErrorResponse;
      safeMessage = body.error?.message ?? safeMessage;
    } catch {
      // Keep the generic message.
    }

    throw new AppError(safeMessage, response.status);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  try {
    return (await response.json()) as TResponse;
  } catch (error) {
    const normalized = normalizeError(error);
    throw new AppError(normalized.safeMessage);
  }
}
