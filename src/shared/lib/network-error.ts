import { messages } from "@/shared/messages";

export const API_UNAVAILABLE_MESSAGE = messages.errors.apiUnavailable;

export function isNetworkFetchFailure(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    return (
      message.includes("failed to fetch") ||
      message.includes("networkerror") ||
      message.includes("load failed") ||
      message.includes("network request failed")
    );
  }

  return false;
}
