export interface UserRecord {
  id: string;
  full_name: string;
  nik_encrypted: string;
  nik_hash: string;
  gender: "L" | "P";
  birth_date: string;
  phone_number: string;
  emergency_contact_phone: string;
  password_hash: string;
  consent_accepted: boolean;
  created_at?: string;
}

export interface NewUserRecord {
  full_name: string;
  nik_encrypted: string;
  nik_hash: string;
  gender: "L" | "P";
  birth_date: string;
  phone_number: string;
  emergency_contact_phone: string;
  password_hash: string;
  consent_accepted: boolean;
}

export interface AuthRepository {
  findByPhone(phoneNumber: string): Promise<UserRecord | null>;
  findByNikHash(nikHash: string): Promise<UserRecord | null>;
  insert(input: NewUserRecord): Promise<UserRecord>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
}

export interface SafeUser {
  id: string;
  fullName: string;
  gender: "L" | "P";
  birthDate: string;
  phoneNumber: string;
  emergencyContactPhone: string;
}

export interface AuthResult {
  token: string;
  expiresIn: string;
  user: SafeUser;
}
