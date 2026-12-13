import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import {
  resetDemoDisaster,
  triggerDemoDisaster,
} from "./demo.controller.js";

/** F9 — `[SIMULASI DEMO]` trigger, isolated from production MAGMA records. */
export const demoRouter = Router();

demoRouter.post("/trigger-disaster", requireAuth, triggerDemoDisaster);
demoRouter.post("/reset", requireAuth, resetDemoDisaster);
