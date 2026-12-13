import { z } from "zod";

export const heartbeatSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type HeartbeatInput = z.infer<typeof heartbeatSchema>;
