import type { Request, Response } from "express";
import { AppError } from "../utils/errors.js";
import { demoService } from "./demo.container.js";
import { demoTriggerSchema } from "./demo.schema.js";

function authenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }
  return req.user.sub;
}

export async function triggerDemoDisaster(
  req: Request,
  res: Response,
): Promise<void> {
  const input = demoTriggerSchema.parse(req.body ?? {});
  res.json(await demoService.trigger(authenticatedUserId(req), input));
}

export async function resetDemoDisaster(
  _req: Request,
  res: Response,
): Promise<void> {
  res.json(await demoService.reset());
}
