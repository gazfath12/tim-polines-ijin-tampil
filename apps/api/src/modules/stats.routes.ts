import { Router } from "express";
import { notImplemented } from "../middlewares/errorHandler.js";

/** F7 — Realtime safe-count per regency (`PRD.md` §3.7). */
export const statsRouter = Router();

statsRouter.get("/safe-count", notImplemented);
