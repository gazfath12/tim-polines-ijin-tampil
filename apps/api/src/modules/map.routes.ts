import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getSatelliteLayers } from "./disasters.controller.js";

export const mapRouter = Router();

mapRouter.get("/satellite-layers", requireAuth, getSatelliteLayers);
