import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { decryptNik, encryptNik, hashNik } from "../utils/crypto.js";
import { AppError } from "../utils/errors.js";
import { signAuthToken } from "../utils/jwt.js";
import { normalizePhone } from "../utils/phone.js";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
} from "./auth.schema.js";
import type {
  AuthRepository,
  AuthResult,
  SafeUser,
  UserRecord,
} from "./auth.types.js";

/** bcrypt cost factor required by AGENTS.md §3.7 (>= 12). */
export const BCRYPT_COST = 12;

function toSafeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    fullName: user.full_name,
    gender: user.gender,
    birthDate: user.birth_date,
    phoneNumber: user.phone_number,
    emergencyContactPhone: user.emergency_contact_phone,
  };
}

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const phoneNumber = normalizePhone(input.phoneNumber);
    const emergencyContactPhone = normalizePhone(input.emergencyContactPhone);

    if (phoneNumber === emergencyContactPhone) {
      throw new AppError(
        400,
        "Nomor kontak darurat tidak boleh sama dengan nomor telepon Anda",
        "EMERGENCY_CONTACT_SAME_AS_PHONE",
      );
    }

    const nikHash = hashNik(input.nik);
    const [existingPhone, existingNik] = await Promise.all([
      this.repo.findByPhone(phoneNumber),
      this.repo.findByNikHash(nikHash),
    ]);

    if (existingPhone) {
      throw new AppError(409, "Nomor telepon sudah terdaftar", "PHONE_TAKEN");
    }
    if (existingNik) {
      throw new AppError(409, "NIK sudah terdaftar", "NIK_TAKEN");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

    const user = await this.repo.insert({
      full_name: input.fullName,
      nik_encrypted: encryptNik(input.nik),
      nik_hash: nikHash,
      gender: input.gender,
      birth_date: input.birthDate,
      phone_number: phoneNumber,
      emergency_contact_phone: emergencyContactPhone,
      password_hash: passwordHash,
      consent_accepted: input.privacyConsent,
    });

    return this.buildResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.repo.findByPhone(
      normalizePhone(input.phoneNumber),
    );

    // Same message for unknown phone and wrong password (no account enumeration).
    if (!user) {
      throw new AppError(
        401,
        "Nomor telepon atau kata sandi salah",
        "INVALID_CREDENTIALS",
      );
    }

    const passwordMatches = await bcrypt.compare(
      input.password,
      user.password_hash,
    );
    if (!passwordMatches) {
      throw new AppError(
        401,
        "Nomor telepon atau kata sandi salah",
        "INVALID_CREDENTIALS",
      );
    }

    return this.buildResult(user);
  }

  /**
   * Demo-MVP password reset: phone + last 4 digits of NIK + birth date.
   * Returns a generic error so the endpoint does not reveal account existence.
   */
  async resetPassword(input: ForgotPasswordInput): Promise<void> {
    const user = await this.repo.findByPhone(
      normalizePhone(input.phoneNumber),
    );

    if (!user || user.birth_date !== input.birthDate) {
      throw new AppError(
        400,
        "Data verifikasi tidak cocok",
        "VERIFICATION_FAILED",
      );
    }

    let nik: string;
    try {
      nik = decryptNik(user.nik_encrypted);
    } catch {
      throw new AppError(
        500,
        "Data akun tidak dapat diverifikasi",
        "ACCOUNT_DATA_ERROR",
      );
    }

    if (!nik.endsWith(input.nikLast4)) {
      throw new AppError(
        400,
        "Data verifikasi tidak cocok",
        "VERIFICATION_FAILED",
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_COST);
    await this.repo.updatePassword(user.id, passwordHash);
  }

  private buildResult(user: UserRecord): AuthResult {
    return {
      token: signAuthToken(user.id, "user"),
      expiresIn: env.JWT_EXPIRES_IN,
      user: toSafeUser(user),
    };
  }
}
