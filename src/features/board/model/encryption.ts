export const ENCRYPTED_PAYLOAD_VERSION = 1;
export const ENCRYPTED_PAYLOAD_ALGORITHM = "AES-GCM-256";

export type EncryptedPayload = {
  v: typeof ENCRYPTED_PAYLOAD_VERSION;
  alg: typeof ENCRYPTED_PAYLOAD_ALGORITHM;
  iv: string;
  ciphertext: string;
};

export function serializeEncryptedPayload(payload: EncryptedPayload) {
  return JSON.stringify(payload);
}

export function parseEncryptedPayload(value: string): EncryptedPayload {
  const parsed = JSON.parse(value) as Partial<EncryptedPayload>;

  if (
    parsed.v !== ENCRYPTED_PAYLOAD_VERSION ||
    parsed.alg !== ENCRYPTED_PAYLOAD_ALGORITHM ||
    typeof parsed.iv !== "string" ||
    typeof parsed.ciphertext !== "string"
  ) {
    throw new Error("Invalid encrypted payload.");
  }

  return {
    v: parsed.v,
    alg: parsed.alg,
    iv: parsed.iv,
    ciphertext: parsed.ciphertext,
  };
}
