import {
  createSignedValue,
  verifySignedValue,
} from "@/features/admin/server/crypto";

export const ADMIN_SESSION_COOKIE = "qa_retro_admin_session";
export const ADMIN_LOGIN_STATE_COOKIE = "qa_retro_admin_oidc";
export const ADMIN_DENIED_COOKIE = "qa_retro_admin_denied";

export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;
export const ADMIN_LOGIN_STATE_MAX_AGE_SECONDS = 60 * 10;
export const ADMIN_DENIED_MAX_AGE_SECONDS = 60 * 10;

const ADMIN_SESSION_KIND = "admin-session";
const ADMIN_LOGIN_STATE_KIND = "admin-login-state";
const ADMIN_DENIED_KIND = "admin-denied";

type AdminSession = {
  telegramId: string;
  username?: string;
};

type AdminLoginState = {
  state: string;
  nonce: string;
  codeVerifier: string;
};

export type AdminDeniedLogin = {
  telegramId: string;
  username?: string;
};

export function createAdminSessionCookieValue(
  session: AdminSession,
  secret: string,
  now?: number,
) {
  return createSignedValue(
    ADMIN_SESSION_KIND,
    session,
    secret,
    ADMIN_SESSION_MAX_AGE_SECONDS,
    now,
  );
}

export function readAdminSessionCookieValue(
  value: string | undefined,
  secret: string,
  now?: number,
) {
  return verifySignedValue(
    value,
    ADMIN_SESSION_KIND,
    secret,
    isAdminSession,
    now,
  );
}

export function createAdminLoginStateCookieValue(
  state: AdminLoginState,
  secret: string,
  now?: number,
) {
  return createSignedValue(
    ADMIN_LOGIN_STATE_KIND,
    state,
    secret,
    ADMIN_LOGIN_STATE_MAX_AGE_SECONDS,
    now,
  );
}

export function readAdminLoginStateCookieValue(
  value: string | undefined,
  secret: string,
  now?: number,
) {
  return verifySignedValue(
    value,
    ADMIN_LOGIN_STATE_KIND,
    secret,
    isAdminLoginState,
    now,
  );
}

export function createAdminDeniedCookieValue(
  denied: AdminDeniedLogin,
  secret: string,
  now?: number,
) {
  return createSignedValue(
    ADMIN_DENIED_KIND,
    denied,
    secret,
    ADMIN_DENIED_MAX_AGE_SECONDS,
    now,
  );
}

export function readAdminDeniedCookieValue(
  value: string | undefined,
  secret: string,
  now?: number,
) {
  return verifySignedValue(
    value,
    ADMIN_DENIED_KIND,
    secret,
    isAdminDeniedLogin,
    now,
  );
}

export function adminCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export function clearAdminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

function isAdminSession(value: unknown): value is AdminSession {
  return isTelegramIdentity(value);
}

function isAdminDeniedLogin(value: unknown): value is AdminDeniedLogin {
  return isTelegramIdentity(value);
}

function isTelegramIdentity(value: unknown): value is AdminSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const identity = value as Record<string, unknown>;

  return (
    typeof identity.telegramId === "string" &&
    /^\d+$/.test(identity.telegramId) &&
    (identity.username === undefined || typeof identity.username === "string")
  );
}

function isAdminLoginState(value: unknown): value is AdminLoginState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const state = value as Record<string, unknown>;

  return (
    typeof state.state === "string" &&
    typeof state.nonce === "string" &&
    typeof state.codeVerifier === "string" &&
    state.state.length > 0 &&
    state.nonce.length > 0 &&
    state.codeVerifier.length > 0
  );
}
