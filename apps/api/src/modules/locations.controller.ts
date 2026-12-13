import type { Request, Response } from "express";
import { AppError } from "../utils/errors.js";
import { locationsService } from "./locations.container.js";
import { heartbeatSchema } from "./locations.schema.js";

export async function heartbeat(req: Request, res: Response): Promise<void> {
  const input = heartbeatSchema.parse(req.body);
  const userId = req.user?.sub;
  if (!userId) {
    throw new AppError(401, "Missing bearer token", "UNAUTHORIZED");
  }

  const result = await locationsService.heartbeat(userId, input);
  res.json(result);
}
