import { AppError, normalizeError } from "@/shared/lib/errors";

type ApiErrorResponse = {
  error?: {
    message?: string;
    type?: string;
  };
};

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

  const response = await fetch(input, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let safeMessage = "Request failed. Please try again.";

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
