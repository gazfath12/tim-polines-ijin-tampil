import type { Request, Response } from "express";
import { statsService } from "./stats.container.js";
import { safeCountQuerySchema } from "./stats.schema.js";

export async function getSafeCount(
  req: Request,
  res: Response,
): Promise<void> {
  const { regency } = safeCountQuerySchema.parse(req.query);
  res.json(await statsService.safeCount(regency));
}
