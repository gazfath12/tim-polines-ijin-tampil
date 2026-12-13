import crypto from "node:crypto";
import { env } from "../config/env.js";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const VERSION = "v1";

function loadKey(raw: string): Buffer {
  const key = /^[0-9a-fA-F]{64}$/.test(raw)
    ? Buffer.from(raw, "hex")
    : Buffer.from(raw, "base64");

  if (key.length !== 32) {
    throw new Error(
      "NIK_ENCRYPTION_KEY must decode to exactly 32 bytes (base64 or 64-char hex)",
    );
  }
  return key;
}

/**
 * Encrypts a 16-digit NIK with AES-256-GCM. Ciphertext format:
 * `v1:<iv_base64>:<auth_tag_base64>:<ciphertext_base64>`
 */
export function encryptNik(nik: string): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, loadKey(env.NIK_ENCRYPTION_KEY), iv);
  const encrypted = Buffer.concat([cipher.update(nik, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptNik(payload: string): string {
  const [version, ivB64, tagB64, dataB64] = payload.split(":");
  if (version !== VERSION || !ivB64 || !tagB64 || !dataB64) {
    throw new Error("Invalid NIK ciphertext format");
  }

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    loadKey(env.NIK_ENCRYPTION_KEY),
    Buffer.from(ivB64, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

/**
 * Deterministic SHA-256 of `nik + pepper`, used for uniqueness checks without
 * ever storing the plaintext NIK.
 */
export function hashNik(nik: string): string {
  return crypto
    .createHash("sha256")
    .update(`${nik}${env.NIK_HASH_PEPPER}`)
    .digest("hex");
}
