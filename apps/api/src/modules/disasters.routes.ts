import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** TTS script lookup for a disaster card (`PRD.md` §3.2). */
export const disastersRouter = Router();

disastersRouter.get("/:id/tts", requireAuth, notImplemented);
