import type { Request, Response } from "express";
import { volunteerService } from "./volunteer.container.js";

export async function getRescueFeed(
  _req: Request,
  res: Response,
): Promise<void> {
  res.json(await volunteerService.rescueFeed());
}
