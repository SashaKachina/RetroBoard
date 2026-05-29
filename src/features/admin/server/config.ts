export type TelegramAdminConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  adminIds: Set<string>;
  sessionSecret: string;
};

type EnvSource = Partial<Record<string, string | undefined>>;

const REQUIRED_ENV_KEYS = [
  "TELEGRAM_CLIENT_ID",
  "TELEGRAM_CLIENT_SECRET",
  "TELEGRAM_REDIRECT_URI",
  "TELEGRAM_ADMIN_IDS",
  "ADMIN_SESSION_SECRET",
] as const;

export class AdminConfigError extends Error {
  public readonly missingKeys: string[];
  public readonly invalidKeys: string[];

  constructor(missingKeys: string[], invalidKeys: string[] = []) {
    const parts = [
      missingKeys.length > 0 ? `missing ${missingKeys.join(", ")}` : undefined,
      invalidKeys.length > 0 ? `invalid ${invalidKeys.join(", ")}` : undefined,
    ].filter(Boolean);

    super(`Admin Telegram auth is not configured: ${parts.join("; ")}`);
    this.name = "AdminConfigError";
    this.missingKeys = missingKeys;
    this.invalidKeys = invalidKeys;
  }
}

export function getTelegramAdminConfig(
  env: EnvSource = process.env,
): TelegramAdminConfig {
  const missingKeys = REQUIRED_ENV_KEYS.filter((key) => !env[key]?.trim());
  const invalidKeys: string[] = [];

  const clientId = env.TELEGRAM_CLIENT_ID?.trim() ?? "";
  if (clientId && !/^\d+$/.test(clientId)) {
    invalidKeys.push("TELEGRAM_CLIENT_ID");
  }

  const redirectUri = env.TELEGRAM_REDIRECT_URI?.trim() ?? "";
  if (redirectUri) {
    try {
      new URL(redirectUri);
    } catch {
      invalidKeys.push("TELEGRAM_REDIRECT_URI");
    }
  }

  const adminIds = parseTelegramAdminIds(env.TELEGRAM_ADMIN_IDS);
  if ((env.TELEGRAM_ADMIN_IDS?.trim() ?? "") && adminIds.size === 0) {
    invalidKeys.push("TELEGRAM_ADMIN_IDS");
  }

  const sessionSecret = env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (sessionSecret && sessionSecret.length < 32) {
    invalidKeys.push("ADMIN_SESSION_SECRET");
  }

  if (missingKeys.length > 0 || invalidKeys.length > 0) {
    throw new AdminConfigError(missingKeys, invalidKeys);
  }

  return {
    clientId,
    clientSecret: env.TELEGRAM_CLIENT_SECRET?.trim() ?? "",
    redirectUri,
    adminIds,
    sessionSecret,
  };
}

/** Temporary: admin UI and APIs are open while Telegram login is hidden. */
export function isAdminOpenAccessEnabled(
  env: EnvSource = process.env,
): boolean {
  const raw = env.ADMIN_OPEN_ACCESS?.trim().toLowerCase();

  if (raw === "false" || raw === "0" || raw === "no") {
    return false;
  }

  if (raw === "true" || raw === "1" || raw === "yes") {
    return true;
  }

  return true;
}

export function parseTelegramAdminIds(value: string | undefined) {
  const ids = new Set<string>();

  for (const item of value?.split(",") ?? []) {
    const id = item.trim();

    if (/^\d+$/.test(id)) {
      ids.add(id);
    }
  }

  return ids;
}

export function logAdminAuthError(context: string, error: unknown) {
  if (process.env.NODE_ENV === "production") {
    console.error(`[admin-auth] ${context} failed`);
    return;
  }

  console.error(`[admin-auth] ${context} failed`, error);
}
