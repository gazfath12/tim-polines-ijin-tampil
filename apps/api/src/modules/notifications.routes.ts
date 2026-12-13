import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import {
  subscribePush,
  unsubscribePush,
} from "./notifications.controller.js";

export const notificationsRouter = Router();

notificationsRouter.post("/subscribe", requireAuth, subscribePush);
notificationsRouter.delete("/subscribe", requireAuth, unsubscribePush);
