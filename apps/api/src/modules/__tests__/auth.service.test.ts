import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { decryptNik } from "../../utils/crypto.js";
import type { RegisterInput } from "../auth.schema.js";
import { AuthService } from "../auth.service.js";
import type {
  AuthRepository,
  NewUserRecord,
  UserRecord,
} from "../auth.types.js";

class InMemoryAuthRepository implements AuthRepository {
  users: UserRecord[] = [];
  private sequence = 0;

  async findByPhone(phoneNumber: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.phone_number === phoneNumber) ?? null;
  }

  async findByNikHash(nikHash: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.nik_hash === nikHash) ?? null;
  }

  async insert(input: NewUserRecord): Promise<UserRecord> {
    const user: UserRecord = {
      id: `user-${++this.sequence}`,
      created_at: new Date().toISOString(),
      ...input,
    };
    this.users.push(user);
    return user;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.find((candidate) => candidate.id === userId);
    if (!user) {
      throw new Error("user not found");
    }
    user.password_hash = passwordHash;
  }
}

const validRegister: RegisterInput = {
  fullName: "Siti Rahmawati",
  nik: "3404012345670001",
  gender: "P",
  birthDate: "1995-04-12",
  phoneNumber: "081234567890",
  emergencyContactPhone: "081398765432",
  password: "rahasia123",
  privacyConsent: true,
};

describe("AuthService", () => {
  let repo: InMemoryAuthRepository;
  let service: AuthService;

  beforeEach(() => {
    repo = new InMemoryAuthRepository();
    service = new AuthService(repo);
  });

  it("registers a user with encrypted NIK and hashed password", async () => {
    const result = await service.register(validRegister);

    expect(result.token).toBeTypeOf("string");
    expect(result.user.phoneNumber).toBe("+6281234567890");
    expect(result.user).not.toHaveProperty("nik");

    const stored = repo.users[0]!;
    expect(stored.nik_encrypted).not.toContain(validRegister.nik);
    expect(stored.nik_encrypted.startsWith("v1:")).toBe(true);
    expect(decryptNik(stored.nik_encrypted)).toBe(validRegister.nik);
    expect(stored.nik_hash).toHaveLength(64);
    expect(stored.password_hash).not.toBe(validRegister.password);
    expect(await bcrypt.compare(validRegister.password, stored.password_hash)).toBe(
      true,
    );
    expect(stored.consent_accepted).toBe(true);
  });

  it("rejects a duplicate phone number", async () => {
    await service.register(validRegister);
    await expect(
      service.register({
        ...validRegister,
        nik: "3404012345670002",
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "PHONE_TAKEN" });
  });

  it("rejects a duplicate NIK", async () => {
    await service.register(validRegister);
    await expect(
      service.register({
        ...validRegister,
        phoneNumber: "081200000002",
        emergencyContactPhone: "081300000003",
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "NIK_TAKEN" });
  });

  it("logs in with a normalised phone number", async () => {
    await service.register(validRegister);
    const result = await service.login({
      phoneNumber: "+62 812-3456-7890",
      password: validRegister.password,
    });
    expect(result.user.id).toBe("user-1");
    expect(result.token).toBeTypeOf("string");
  });

  it("rejects an invalid password without revealing the account", async () => {
    await service.register(validRegister);
    await expect(
      service.login({
        phoneNumber: validRegister.phoneNumber,
        password: "wrong-password",
      }),
    ).rejects.toMatchObject({ statusCode: 401, code: "INVALID_CREDENTIALS" });
  });

  it("resets the password with phone + last4 NIK + birth date", async () => {
    await service.register(validRegister);

    await expect(
      service.resetPassword({
        phoneNumber: validRegister.phoneNumber,
        nikLast4: "9999",
        birthDate: validRegister.birthDate,
        newPassword: "baru12345",
      }),
    ).rejects.toMatchObject({ code: "VERIFICATION_FAILED" });

    await service.resetPassword({
      phoneNumber: validRegister.phoneNumber,
      nikLast4: "0001",
      birthDate: validRegister.birthDate,
      newPassword: "baru12345",
    });

    await expect(
      service.login({
        phoneNumber: validRegister.phoneNumber,
        password: "baru12345",
      }),
    ).resolves.toMatchObject({ user: { id: "user-1" } });
  });
});
