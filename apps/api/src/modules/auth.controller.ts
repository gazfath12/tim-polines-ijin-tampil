import type { Request, Response } from "express";
import { authService } from "./auth.container.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from "./auth.schema.js";

export async function register(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body);
  const result = await authService.register(input);
  res.status(201).json(result);
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  const result = await authService.login(input);
  res.json(result);
}

export async function forgotPassword(
  req: Request,
  res: Response,
): Promise<void> {
  const input = forgotPasswordSchema.parse(req.body);
  await authService.resetPassword(input);
  res.json({
    message:
      "Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru.",
  });
}
