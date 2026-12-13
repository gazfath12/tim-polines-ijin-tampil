import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getHomescreen } from "./disasters.controller.js";

export const homescreenRouter = Router();

homescreenRouter.get("/", requireAuth, getHomescreen);
