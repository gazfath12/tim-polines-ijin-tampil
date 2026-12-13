import { describe, expect, it } from "vitest";
import { decryptNik, encryptNik, hashNik } from "../crypto.js";

const NIK = "3404012345670001";

describe("crypto", () => {
  it("round-trips a NIK through AES-256-GCM", () => {
    const encrypted = encryptNik(NIK);
    expect(encrypted).not.toContain(NIK);
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(decryptNik(encrypted)).toBe(NIK);
  });

  it("produces a different ciphertext for each encryption", () => {
    expect(encryptNik(NIK)).not.toBe(encryptNik(NIK));
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = encryptNik(NIK);
    const parts = encrypted.split(":");
    parts[3] = Buffer.from("tampered").toString("base64");
    expect(() => decryptNik(parts.join(":"))).toThrow();
  });

  it("hashes deterministically and without the plaintext", () => {
    const hash = hashNik(NIK);
    expect(hash).toBe(hashNik(NIK));
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain(NIK);
  });
});
