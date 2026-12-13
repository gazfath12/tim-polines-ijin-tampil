import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { notImplemented } from "../middlewares/errorHandler.js";

/** F9 — `[SIMULASI DEMO]` trigger, isolated from production MAGMA records. */
export const demoRouter = Router();

demoRouter.post("/trigger-disaster", requireAuth, notImplemented);
