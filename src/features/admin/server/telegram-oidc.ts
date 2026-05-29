import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import type { TelegramAdminConfig } from "@/features/admin/server/config";

const TELEGRAM_ISSUER = "https://oauth.telegram.org";
const TELEGRAM_AUTHORIZATION_ENDPOINT = "https://oauth.telegram.org/auth";
const TELEGRAM_TOKEN_ENDPOINT = "https://oauth.telegram.org/token";
const TELEGRAM_JWKS_URL = "https://oauth.telegram.org/.well-known/jwks.json";

const telegramJwks = createRemoteJWKSet(new URL(TELEGRAM_JWKS_URL));

export type TelegramVerifiedIdentity = {
  telegramId: string;
  username?: string;
};

type TelegramTokenResponse = {
  idToken: string;
};

type FetchLike = (input: string | URL, init: RequestInit) => Promise<Response>;

export function buildTelegramAuthorizationUrl({
  config,
  state,
  nonce,
  codeChallenge,
}: {
  config: TelegramAdminConfig;
  state: string;
  nonce: string;
  codeChallenge: string;
}) {
  const url = new URL(TELEGRAM_AUTHORIZATION_ENDPOINT);

  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  return url;
}

export async function exchangeTelegramCodeForToken({
  config,
  code,
  codeVerifier,
  fetchImpl = fetch,
}: {
  config: TelegramAdminConfig;
  code: string;
  codeVerifier: string;
  fetchImpl?: FetchLike;
}): Promise<TelegramTokenResponse> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    code_verifier: codeVerifier,
  });
  const credentials = Buffer.from(
    `${config.clientId}:${config.clientSecret}`,
  ).toString("base64");

  const response = await fetchImpl(TELEGRAM_TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    throw new Error("Telegram token exchange failed.");
  }

  const payload = (await response.json().catch(() => null)) as unknown;

  if (!isTelegramTokenPayload(payload)) {
    throw new Error("Telegram token response is invalid.");
  }

  return { idToken: payload.id_token };
}

export async function verifyTelegramIdToken({
  config,
  idToken,
  nonce,
}: {
  config: TelegramAdminConfig;
  idToken: string;
  nonce: string;
}) {
  const { payload } = await jwtVerify(idToken, telegramJwks, {
    issuer: TELEGRAM_ISSUER,
    audience: config.clientId,
  });

  return parseTelegramIdentityClaims(payload, nonce);
}

export function parseTelegramIdentityClaims(
  payload: JWTPayload,
  expectedNonce: string,
): TelegramVerifiedIdentity {
  if (payload.nonce !== expectedNonce) {
    throw new Error("Telegram nonce mismatch.");
  }

  const telegramId = normalizeTelegramId(
    (payload as JWTPayload & { id?: unknown }).id,
  );

  if (!telegramId) {
    throw new Error("Telegram user id is missing.");
  }

  const username = normalizeTelegramUsername(
    (payload as JWTPayload & { preferred_username?: unknown })
      .preferred_username,
  );

  return { telegramId, username };
}

export function resolveTelegramAdminAccess(
  config: Pick<TelegramAdminConfig, "adminIds">,
  identity: TelegramVerifiedIdentity,
) {
  return config.adminIds.has(identity.telegramId) ? "allowed" : "denied";
}

function normalizeTelegramId(value: unknown) {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) {
    return String(value);
  }

  if (typeof value === "string" && /^\d+$/.test(value)) {
    return value;
  }

  return null;
}

function normalizeTelegramUsername(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const username = value.trim();

  return username ? username : undefined;
}

function isTelegramTokenPayload(value: unknown): value is { id_token: string } {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as Record<string, unknown>).id_token === "string"
  );
}
