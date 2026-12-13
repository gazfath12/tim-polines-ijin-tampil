import type { Request, Response } from "express";
import { AppError } from "../utils/errors.js";
import { evacuationService } from "./evacuation.container.js";
import { confirmSafeSchema, sessionIdSchema } from "./evacuation.schema.js";

function authenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }
  return req.user.sub;
}

export async function getActiveEvacuation(
  req: Request,
  res: Response,
): Promise<void> {
  res.json(await evacuationService.active(authenticatedUserId(req)));
}

export async function confirmSafe(
  req: Request,
  res: Response,
): Promise<void> {
  const sessionId = sessionIdSchema.parse(req.params.sessionId);
  const input = confirmSafeSchema.parse(req.body ?? {});

  res.json(
    await evacuationService.confirmSafe(
      authenticatedUserId(req),
      sessionId,
      input,
    ),
  );
}
