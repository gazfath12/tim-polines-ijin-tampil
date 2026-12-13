import { z } from "zod";

export const sessionIdSchema = z.string().uuid();

const coordinatePairSchema = z
  .object({
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .refine(
    (value) =>
      (value.latitude === undefined) === (value.longitude === undefined),
    {
      message: "latitude dan longitude harus dikirim bersamaan",
      path: ["latitude"],
    },
  );

export const confirmSafeSchema = coordinatePairSchema;

export type ConfirmSafeInput = z.infer<typeof confirmSafeSchema>;
