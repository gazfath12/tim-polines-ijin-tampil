import { Router } from "express";
import { authRateLimiter } from "../middlewares/rateLimit.js";
import {
  forgotPassword,
  login,
  register,
} from "./auth.controller.js";

/** F1 — Welcome Screen & Authentication (`PRD.md` §3.1). */
export const authRouter = Router();

authRouter.use(authRateLimiter);
authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/forgot-password", forgotPassword);
