import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AdminConfigError,
  getTelegramAdminConfig,
  isAdminOpenAccessEnabled,
  parseTelegramAdminIds,
} from "@/features/admin/server/config";
import {
  createAdminLoginStateCookieValue,
  createAdminSessionCookieValue,
  readAdminLoginStateCookieValue,
  readAdminSessionCookieValue,
} from "@/features/admin/server/session";
import {
  buildTelegramAuthorizationUrl,
  exchangeTelegramCodeForToken,
  parseTelegramIdentityClaims,
  resolveTelegramAdminAccess,
} from "@/features/admin/server/telegram-oidc";

const config = {
  clientId: "123456",
  clientSecret: "telegram-client-secret",
  redirectUri: "https://example.com/auth/telegram/callback",
  adminIds: new Set(["123456789"]),
  sessionSecret: "a-secure-session-secret-with-32-chars",
};

describe("Telegram admin auth", () => {
  it("enables open admin access by default and respects ADMIN_OPEN_ACCESS", () => {
    assert.equal(isAdminOpenAccessEnabled({}), true);
    assert.equal(isAdminOpenAccessEnabled({ ADMIN_OPEN_ACCESS: "true" }), true);
    assert.equal(isAdminOpenAccessEnabled({ ADMIN_OPEN_ACCESS: "false" }), false);
  });

  it("parses only numeric Telegram admin ids", () => {
    assert.deepEqual(
      [...parseTelegramAdminIds("123456789, @user, 987654321, abc, 123")],
      ["123456789", "987654321", "123"],
    );
  });

  it("reads required Telegram admin configuration from env", () => {
    const parsed = getTelegramAdminConfig({
      TELEGRAM_CLIENT_ID: config.clientId,
      TELEGRAM_CLIENT_SECRET: config.clientSecret,
      TELEGRAM_REDIRECT_URI: config.redirectUri,
      TELEGRAM_ADMIN_IDS: "123456789,987654321",
      ADMIN_SESSION_SECRET: config.sessionSecret,
    });

    assert.equal(parsed.clientId, config.clientId);
    assert.equal(parsed.redirectUri, config.redirectUri);
    assert.deepEqual([...parsed.adminIds], ["123456789", "987654321"]);
  });

  it("rejects missing or invalid Telegram admin configuration", () => {
    assert.throws(
      () =>
        getTelegramAdminConfig({
          TELEGRAM_CLIENT_ID: "not-a-number",
          TELEGRAM_CLIENT_SECRET: "secret",
          TELEGRAM_REDIRECT_URI: "not-a-url",
          TELEGRAM_ADMIN_IDS: "username",
          ADMIN_SESSION_SECRET: "short",
        }),
      AdminConfigError,
    );
  });

  it("signs, verifies, rejects tampering, and expires admin session cookies", () => {
    const now = 1_700_000_000_000;
    const cookie = createAdminSessionCookieValue(
      { telegramId: "123456789", username: "qa_admin" },
      config.sessionSecret,
      now,
    );

    assert.deepEqual(
      readAdminSessionCookieValue(cookie, config.sessionSecret, now + 1000),
      { telegramId: "123456789", username: "qa_admin" },
    );
    assert.equal(
      readAdminSessionCookieValue(
        `${cookie.slice(0, -1)}x`,
        config.sessionSecret,
        now + 1000,
      ),
      null,
    );
    assert.equal(
      readAdminSessionCookieValue(
        cookie,
        config.sessionSecret,
        now + 60 * 60 * 9 * 1000,
      ),
      null,
    );
  });

  it("round-trips signed OIDC state cookies", () => {
    const value = createAdminLoginStateCookieValue(
      {
        state: "state-token",
        nonce: "nonce-token",
        codeVerifier: "code-verifier",
      },
      config.sessionSecret,
    );

    assert.deepEqual(
      readAdminLoginStateCookieValue(value, config.sessionSecret),
      {
        state: "state-token",
        nonce: "nonce-token",
        codeVerifier: "code-verifier",
      },
    );
  });

  it("builds Telegram OIDC authorization URLs with state, nonce, and PKCE", () => {
    const url = buildTelegramAuthorizationUrl({
      config,
      state: "state-token",
      nonce: "nonce-token",
      codeChallenge: "pkce-challenge",
    });

    assert.equal(url.origin + url.pathname, "https://oauth.telegram.org/auth");
    assert.equal(url.searchParams.get("client_id"), config.clientId);
    assert.equal(url.searchParams.get("redirect_uri"), config.redirectUri);
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("scope"), "openid profile");
    assert.equal(url.searchParams.get("state"), "state-token");
    assert.equal(url.searchParams.get("nonce"), "nonce-token");
    assert.equal(url.searchParams.get("code_challenge"), "pkce-challenge");
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  });

  it("exchanges Telegram authorization codes server-side", async () => {
    let requestInit: RequestInit | undefined;
    const token = await exchangeTelegramCodeForToken({
      config,
      code: "telegram-code",
      codeVerifier: "verifier",
      fetchImpl: async (_input, init) => {
        requestInit = init;
        return new Response(JSON.stringify({ id_token: "verified-id-token" }));
      },
    });

    assert.equal(token.idToken, "verified-id-token");
    assert.equal(requestInit?.method, "POST");
    assert.match(
      String((requestInit?.headers as Record<string, string>).Authorization),
      /^Basic /,
    );
    assert.match(String(requestInit?.body), /code=telegram-code/);
    assert.match(String(requestInit?.body), /code_verifier=verifier/);
  });

  it("extracts numeric Telegram id and checks whitelist access", () => {
    const identity = parseTelegramIdentityClaims(
      {
        iss: "https://oauth.telegram.org",
        aud: config.clientId,
        exp: Math.floor(Date.now() / 1000) + 60,
        nonce: "nonce-token",
        id: 123456789,
        preferred_username: "qa_admin",
      },
      "nonce-token",
    );

    assert.deepEqual(identity, {
      telegramId: "123456789",
      username: "qa_admin",
    });
    assert.equal(resolveTelegramAdminAccess(config, identity), "allowed");
    assert.equal(
      resolveTelegramAdminAccess(config, { telegramId: "111111" }),
      "denied",
    );
  });

  it("rejects Telegram claims with a wrong nonce or missing user id", () => {
    assert.throws(() =>
      parseTelegramIdentityClaims(
        { nonce: "other", id: 123456789 },
        "nonce-token",
      ),
    );
    assert.throws(() =>
      parseTelegramIdentityClaims({ nonce: "nonce-token" }, "nonce-token"),
    );
  });
});
