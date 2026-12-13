import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** F6 — Emergency popup lifecycle & anti-BOLA confirm-safe (`PRD.md` §3.6). */
export const evacuationRouter = Router();

evacuationRouter.get("/active", requireAuth, notImplemented);
evacuationRouter.post("/:sessionId/confirm-safe", requireAuth, notImplemented);
