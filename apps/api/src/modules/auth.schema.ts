import { z } from "zod";
import { normalizePhone } from "../utils/phone.js";

const phoneNumber = z.preprocess(
  (value) =>
    typeof value === "string" ? value.trim().replace(/[^\d+]/g, "") : value,
  z
    .string()
    .min(9, "Nomor telepon minimal 9 digit")
    .regex(/^(?:\+62|62|0)[0-9]{8,14}$/, "Format nomor telepon tidak valid"),
);

const birthDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir harus berformat YYYY-MM-DD")
  .refine((value) => !Number.isNaN(Date.parse(value)), "Tanggal lahir tidak valid")
  .refine(
    (value) => Date.parse(value) <= Date.now(),
    "Tanggal lahir tidak boleh di masa depan",
  );

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Nama lengkap minimal 3 karakter")
      .max(100, "Nama lengkap maksimal 100 karakter"),
    nik: z.string().trim().regex(/^\d{16}$/, "NIK wajib 16 digit angka"),
    gender: z.enum(["L", "P"]),
    birthDate,
    phoneNumber,
    emergencyContactPhone: phoneNumber,
    password: z.string().min(8, "Kata sandi minimal 8 karakter"),
    privacyConsent: z.literal(true, {
      message: "Persetujuan privasi wajib dicentang",
    }),
  })
  .superRefine((data, ctx) => {
    if (
      normalizePhone(data.emergencyContactPhone) ===
      normalizePhone(data.phoneNumber)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["emergencyContactPhone"],
        message:
          "Nomor kontak darurat tidak boleh sama dengan nomor telepon Anda",
      });
    }
  });

export const loginSchema = z.object({
  phoneNumber,
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export const forgotPasswordSchema = z.object({
  phoneNumber,
  nikLast4: z.string().regex(/^\d{4}$/, "4 digit terakhir NIK wajib angka"),
  birthDate,
  newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
