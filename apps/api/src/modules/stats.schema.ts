import { z } from "zod";

export const safeCountQuerySchema = z.object({
  regency: z.string().trim().min(1).max(100),
});

export type SafeCountQuery = z.infer<typeof safeCountQuerySchema>;
