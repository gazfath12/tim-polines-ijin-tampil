import { z } from "zod";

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

export const demoTriggerSchema = coordinatePairSchema.extend({
  scenario: z.enum(["MERAPI_AWAS", "TSUNAMI"]).default("MERAPI_AWAS"),
});

export type DemoTriggerBody = z.infer<typeof demoTriggerSchema>;
