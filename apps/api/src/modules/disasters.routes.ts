import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getTts } from "./disasters.controller.js";

export const disastersRouter = Router();

disastersRouter.get("/:id/tts", requireAuth, getTts);
