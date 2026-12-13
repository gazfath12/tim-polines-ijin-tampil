import { z } from "zod";

export const satelliteLayersQuerySchema = z
  .object({
    event_id: z.string().uuid("event_id harus berupa UUID yang valid").optional(),
    lat: z.coerce
      .number()
      .min(-90, "lat harus di antara -90 dan 90")
      .max(90, "lat harus di antara -90 dan 90")
      .optional(),
    lng: z.coerce
      .number()
      .min(-180, "lng harus di antara -180 dan 180")
      .max(180, "lng harus di antara -180 dan 180")
      .optional(),
  })
  .refine((value) => (value.lat === undefined) === (value.lng === undefined), {
    message: "lat dan lng harus dikirim bersamaan",
    path: ["lat"],
  });

export type SatelliteLayersQueryInput = z.infer<
  typeof satelliteLayersQuerySchema
>;
