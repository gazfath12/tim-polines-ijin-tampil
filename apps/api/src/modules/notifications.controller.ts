import type { Request, Response } from "express";
import { AppError } from "../utils/errors.js";
import { notificationsService } from "./notifications.container.js";
import {
  subscribeSchema,
  unsubscribeSchema,
} from "./notifications.schema.js";

function authenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }
  return req.user.sub;
}

export async function subscribePush(
  req: Request,
  res: Response,
): Promise<void> {
  const input = subscribeSchema.parse(req.body ?? {});
  await notificationsService.subscribe(authenticatedUserId(req), input);
  res.status(201).json({ subscribed: true });
}

export async function unsubscribePush(
  req: Request,
  res: Response,
): Promise<void> {
  const input = unsubscribeSchema.parse(req.body ?? {});
  await notificationsService.unsubscribe(authenticatedUserId(req), input);
  res.json({ subscribed: false });
}
