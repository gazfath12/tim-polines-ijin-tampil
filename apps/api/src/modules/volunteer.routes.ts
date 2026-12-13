import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { getRescueFeed } from "./volunteer.controller.js";

export const volunteerRouter = Router();

volunteerRouter.get(
  "/rescue-feed",
  requireAuth,
  requireRole("volunteer"),
  getRescueFeed,
);
