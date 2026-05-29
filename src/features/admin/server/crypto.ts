import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export function createRandomToken(byteLength = 32) {
  return base64UrlEncode(randomBytes(byteLength));
}

export function createPkcePair() {
  const codeVerifier = createRandomToken(32);
  const codeChallenge = base64UrlEncode(
    createHash("sha256").update(codeVerifier).digest(),
  );

  return { codeVerifier, codeChallenge };
}

export function createSignedValue<T>(
  kind: string,
  data: T,
  secret: string,
  maxAgeSeconds: number,
  now = Date.now(),
) {
  const envelope = {
    v: 1,
    kind,
    iat: now,
    exp: now + maxAgeSeconds * 1000,
    data,
  };
  const payload = base64UrlEncode(Buffer.from(JSON.stringify(envelope)));
  const signature = sign(payload, secret);

  return `${payload}.${signature}`;
}

export function verifySignedValue<T>(
  value: string | undefined,
  kind: string,
  secret: string,
  isData: (data: unknown) => data is T,
  now = Date.now(),
): T | null {
  if (!value) {
    return null;
  }

  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra) {
    return null;
  }

  if (!isValidSignature(payload, signature, secret)) {
    return null;
  }

  try {
    const envelope = JSON.parse(
      base64UrlDecode(payload).toString("utf8"),
    ) as unknown;

    if (!isSignedEnvelope(envelope) || envelope.kind !== kind) {
      return null;
    }

    if (envelope.exp <= now || !isData(envelope.data)) {
      return null;
    }

    return envelope.data;
  } catch {
    return null;
  }
}

function base64UrlEncode(value: Buffer) {
  return value
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "=",
  );

  return Buffer.from(padded, "base64");
}

function sign(payload: string, secret: string) {
  return base64UrlEncode(createHmac("sha256", secret).update(payload).digest());
}

function isValidSignature(payload: string, signature: string, secret: string) {
  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(signature);

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

type SignedEnvelope = {
  v: 1;
  kind: string;
  iat: number;
  exp: number;
  data: unknown;
};

function isSignedEnvelope(value: unknown): value is SignedEnvelope {
  if (!value || typeof value !== "object") {
    return false;
  }

  const envelope = value as Record<string, unknown>;

  return (
    envelope.v === 1 &&
    typeof envelope.kind === "string" &&
    typeof envelope.iat === "number" &&
    typeof envelope.exp === "number" &&
    Number.isFinite(envelope.iat) &&
    Number.isFinite(envelope.exp)
  );
}
