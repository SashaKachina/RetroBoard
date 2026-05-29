import { NextResponse, type NextRequest } from "next/server";
import {
  getTelegramAdminConfig,
  isAdminOpenAccessEnabled,
  logAdminAuthError,
  type TelegramAdminConfig,
} from "@/features/admin/server/config";
import {
  createPkcePair,
  createRandomToken,
} from "@/features/admin/server/crypto";
import {
  ADMIN_DENIED_COOKIE,
  ADMIN_DENIED_MAX_AGE_SECONDS,
  ADMIN_LOGIN_STATE_COOKIE,
  ADMIN_LOGIN_STATE_MAX_AGE_SECONDS,
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  adminCookieOptions,
  clearAdminCookieOptions,
  createAdminDeniedCookieValue,
  createAdminLoginStateCookieValue,
  createAdminSessionCookieValue,
  readAdminLoginStateCookieValue,
  readAdminSessionCookieValue,
} from "@/features/admin/server/session";
import {
  buildTelegramAuthorizationUrl,
  exchangeTelegramCodeForToken,
  resolveTelegramAdminAccess,
  verifyTelegramIdToken,
  type TelegramVerifiedIdentity,
} from "@/features/admin/server/telegram-oidc";

export async function createTelegramStartResponse(request: NextRequest) {
  try {
    const config = getTelegramAdminConfig();
    const { codeVerifier, codeChallenge } = createPkcePair();
    const loginState = {
      state: createRandomToken(24),
      nonce: createRandomToken(24),
      codeVerifier,
    };
    const authUrl = buildTelegramAuthorizationUrl({
      config,
      state: loginState.state,
      nonce: loginState.nonce,
      codeChallenge,
    });
    const response = NextResponse.redirect(authUrl);

    response.cookies.set(
      ADMIN_LOGIN_STATE_COOKIE,
      createAdminLoginStateCookieValue(loginState, config.sessionSecret),
      adminCookieOptions(ADMIN_LOGIN_STATE_MAX_AGE_SECONDS),
    );

    return response;
  } catch (error) {
    logAdminAuthError("telegram start", error);
    return redirectHomeWithLoginError(request);
  }
}

export async function createTelegramCallbackResponse(request: NextRequest) {
  try {
    const config = getTelegramAdminConfig();
    const authError = request.nextUrl.searchParams.get("error");
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");

    if (authError || !code || !state) {
      throw new Error("Telegram callback did not include a valid code.");
    }

    const loginState = readAdminLoginStateCookieValue(
      request.cookies.get(ADMIN_LOGIN_STATE_COOKIE)?.value,
      config.sessionSecret,
    );

    if (!loginState || loginState.state !== state) {
      throw new Error("Telegram callback state mismatch.");
    }

    const { idToken } = await exchangeTelegramCodeForToken({
      config,
      code,
      codeVerifier: loginState.codeVerifier,
    });
    const identity = await verifyTelegramIdToken({
      config,
      idToken,
      nonce: loginState.nonce,
    });

    return createAuthenticatedRedirect(request, config, identity);
  } catch (error) {
    logAdminAuthError("telegram callback", error);
    const response = redirectHomeWithLoginError(request);
    clearCookie(response, ADMIN_LOGIN_STATE_COOKIE);
    return response;
  }
}

export function createAdminLogoutResponse(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", request.url), {
    status: 303,
  });

  clearCookie(response, ADMIN_SESSION_COOKIE);
  clearCookie(response, ADMIN_DENIED_COOKIE);
  clearCookie(response, ADMIN_LOGIN_STATE_COOKIE);

  return response;
}

export function hasAdminAccess(request: NextRequest) {
  if (isAdminOpenAccessEnabled()) {
    return true;
  }

  return Boolean(readAdminSessionFromRequest(request));
}

export function readAdminSessionFromRequest(request: NextRequest) {
  if (isAdminOpenAccessEnabled()) {
    return null;
  }

  try {
    const config = getTelegramAdminConfig();

    return readAdminSessionCookieValue(
      request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
      config.sessionSecret,
    );
  } catch (error) {
    logAdminAuthError("admin session read", error);
    return null;
  }
}

function createAuthenticatedRedirect(
  request: NextRequest,
  config: TelegramAdminConfig,
  identity: TelegramVerifiedIdentity,
) {
  const response = NextResponse.redirect(new URL("/admin", request.url));

  clearCookie(response, ADMIN_LOGIN_STATE_COOKIE);

  if (resolveTelegramAdminAccess(config, identity) === "allowed") {
    clearCookie(response, ADMIN_DENIED_COOKIE);
    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      createAdminSessionCookieValue(identity, config.sessionSecret),
      adminCookieOptions(ADMIN_SESSION_MAX_AGE_SECONDS),
    );
    return response;
  }

  logAdminAuthError(
    "telegram denied admin login",
    new Error("Telegram user is not in admin allowlist."),
  );
  clearCookie(response, ADMIN_SESSION_COOKIE);
  response.cookies.set(
    ADMIN_DENIED_COOKIE,
    createAdminDeniedCookieValue(identity, config.sessionSecret),
    adminCookieOptions(ADMIN_DENIED_MAX_AGE_SECONDS),
  );

  return response;
}

function redirectHomeWithLoginError(request: NextRequest) {
  return NextResponse.redirect(
    new URL("/?adminLoginError=telegram", request.url),
  );
}

function clearCookie(response: NextResponse, name: string) {
  response.cookies.set(name, "", clearAdminCookieOptions());
}
