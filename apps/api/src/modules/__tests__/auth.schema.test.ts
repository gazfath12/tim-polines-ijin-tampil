import { describe, expect, it } from "vitest";
import { forgotPasswordSchema, loginSchema, registerSchema } from "../auth.schema.js";

const validRegister = {
  fullName: "Siti Rahmawati",
  nik: "3404012345670001",
  gender: "P" as const,
  birthDate: "1995-04-12",
  phoneNumber: "081234567890",
  emergencyContactPhone: "081398765432",
  password: "rahasia123",
  privacyConsent: true as const,
};

describe("auth.schema", () => {
  it("accepts a valid registration payload", () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true);
  });

  it("normalises phone formatting before validating", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      phoneNumber: "+62 812-3456-7890",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.phoneNumber).toBe("+6281234567890");
    }
  });

  it("rejects a NIK that is not 16 digits", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      nik: "340401234567000",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an emergency contact equal to the phone (normalised)", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      emergencyContactPhone: "+6281234567890",
    });
    expect(result.success).toBe(false);
  });

  it("requires explicit privacy consent", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      privacyConsent: false,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a short password", () => {
    expect(
      registerSchema.safeParse({ ...validRegister, password: "short" }).success,
    ).toBe(false);
  });

  it("rejects a future birth date", () => {
    expect(
      registerSchema.safeParse({ ...validRegister, birthDate: "2999-01-01" })
        .success,
    ).toBe(false);
  });

  it("validates login and forgot-password payloads", () => {
    expect(
      loginSchema.safeParse({
        phoneNumber: "081234567890",
        password: "rahasia123",
      }).success,
    ).toBe(true);
    expect(
      forgotPasswordSchema.safeParse({
        phoneNumber: "081234567890",
        nikLast4: "0001",
        birthDate: "1995-04-12",
        newPassword: "baru12345",
      }).success,
    ).toBe(true);
    expect(
      forgotPasswordSchema.safeParse({
        phoneNumber: "081234567890",
        nikLast4: "12",
        birthDate: "1995-04-12",
        newPassword: "baru12345",
      }).success,
    ).toBe(false);
  });
});
