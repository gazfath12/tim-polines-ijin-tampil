import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** F5 — Satellite map layers (`PRD.md` §3.5). */
export const mapRouter = Router();

mapRouter.get("/satellite-layers", requireAuth, notImplemented);
