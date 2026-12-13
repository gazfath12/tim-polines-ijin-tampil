import type { Request, Response } from "express";
import { z } from "zod";
import { disastersService } from "./disasters.container.js";
import { satelliteLayersQuerySchema } from "./map.schema.js";

const idSchema = z.string().uuid();

export async function getHomescreen(
  _req: Request,
  res: Response,
): Promise<void> {
  res.json(await disastersService.homescreen());
}

export async function getSatelliteLayers(
  req: Request,
  res: Response,
): Promise<void> {
  const query = satelliteLayersQuerySchema.parse(req.query);
  res.json(await disastersService.satelliteLayers(query));
}

export async function getTts(req: Request, res: Response): Promise<void> {
  const id = idSchema.parse(req.params.id);
  res.json(await disastersService.tts(id));
}
