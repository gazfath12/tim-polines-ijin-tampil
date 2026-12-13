import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AuthTokenPayload extends JwtPayload {
  sub: string;
  role: "user" | "volunteer";
}

export function signAuthToken(
  userId: string,
  role: AuthTokenPayload["role"] = "user",
): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    subject: userId,
  };
  return jwt.sign({ role }, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    (decoded.role !== "user" && decoded.role !== "volunteer")
  ) {
    throw new Error("Invalid token payload");
  }
  return decoded as AuthTokenPayload;
}
