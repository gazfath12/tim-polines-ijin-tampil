import { z } from "zod";

const subscriptionSchema = z.object({
  endpoint: z.string().url("endpoint harus berupa URL yang valid"),
  keys: z.object({
    p256dh: z.string().min(1, "p256dh wajib diisi"),
    auth: z.string().min(1, "auth wajib diisi"),
  }),
});

export const subscribeSchema = subscriptionSchema;

export const unsubscribeSchema = z.object({
  endpoint: z.string().url("endpoint harus berupa URL yang valid"),
});

export type SubscribeInput = z.infer<typeof subscribeSchema>;
export type UnsubscribeInput = z.infer<typeof unsubscribeSchema>;
