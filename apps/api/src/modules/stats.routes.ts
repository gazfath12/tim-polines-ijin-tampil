import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getSafeCount } from "./stats.controller.js";

export const statsRouter = Router();

statsRouter.get("/safe-count", requireAuth, getSafeCount);
