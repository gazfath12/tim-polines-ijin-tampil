import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** Protected volunteer rescue feed (`AGENTS.md` §3.7). */
export const volunteerRouter = Router();

volunteerRouter.get(
  "/rescue-feed",
  requireAuth,
  requireRole("volunteer"),
  notImplemented,
);
