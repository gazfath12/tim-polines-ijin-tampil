import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** F4 — GPS heartbeat & hazard-zone evaluation (`PRD.md` §3.4). */
export const locationsRouter = Router();

locationsRouter.post("/heartbeat", requireAuth, notImplemented);
