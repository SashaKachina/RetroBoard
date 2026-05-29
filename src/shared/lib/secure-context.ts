import { messages } from "@/shared/messages";

export const INSECURE_CONTEXT_MESSAGE = messages.errors.insecureContext;

export function isInsecureBrowserContext(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  if (window.isSecureContext) {
    return false;
  }

  return !window.crypto?.subtle;
}
