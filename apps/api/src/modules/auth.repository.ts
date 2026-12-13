import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/errors.js";
import type {
  AuthRepository,
  NewUserRecord,
  UserRecord,
} from "./auth.types.js";

const USERS_TABLE = "users";

export const supabaseAuthRepository: AuthRepository = {
  async findByPhone(phoneNumber: string): Promise<UserRecord | null> {
    const { data, error } = await supabase
      .from(USERS_TABLE)
      .select("*")
      .eq("phone_number", phoneNumber)
      .maybeSingle();

    if (error) {
      throw new Error(`users lookup by phone failed: ${error.message}`);
    }
    return (data as UserRecord | null) ?? null;
  },

  async findByNikHash(nikHash: string): Promise<UserRecord | null> {
    const { data, error } = await supabase
      .from(USERS_TABLE)
      .select("*")
      .eq("nik_hash", nikHash)
      .maybeSingle();

    if (error) {
      throw new Error(`users lookup by nik_hash failed: ${error.message}`);
    }
    return (data as UserRecord | null) ?? null;
  },

  async insert(input: NewUserRecord): Promise<UserRecord> {
    const { data, error } = await supabase
      .from(USERS_TABLE)
      .insert(input)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new AppError(
          409,
          "Data pengguna sudah terdaftar",
          "DUPLICATE_USER",
        );
      }
      throw new Error(`users insert failed: ${error.message}`);
    }
    return data as UserRecord;
  },

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    const { error } = await supabase
      .from(USERS_TABLE)
      .update({
        password_hash: passwordHash,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (error) {
      throw new Error(`users password update failed: ${error.message}`);
    }
  },
};
