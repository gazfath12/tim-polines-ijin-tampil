import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { confirmSafe, getActiveEvacuation } from "./evacuation.controller.js";

export const evacuationRouter = Router();

evacuationRouter.get("/active", requireAuth, getActiveEvacuation);
evacuationRouter.post(
  "/:sessionId/confirm-safe",
  requireAuth,
  confirmSafe,
);
