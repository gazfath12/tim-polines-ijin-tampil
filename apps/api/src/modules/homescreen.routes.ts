import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** F2 — Minimalist Homescreen (`PRD.md` §3.2). */
export const homescreenRouter = Router();

homescreenRouter.get("/", requireAuth, notImplemented);
