import * as webpushNs from "web-push";

const webpush = (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;
import { env } from "../config/env.js";
import type {
  PushPayload,
  PushSender,
  PushSubscriptionKeys,
} from "./notifications.types.js";

export class WebPushGoneError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebPushGoneError";
  }
}

let configured = false;

function configure(): boolean {
  if (configured) {
    return true;
  }
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return false;
  }
  webpush.setVapidDetails(
    env.VAPID_SUBJECT,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY,
  );
  configured = true;
  return true;
}

export const webPushSender: PushSender = {
  async send(subscription: PushSubscriptionKeys, payload: PushPayload) {
    if (!configure()) {
      return;
    }

    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: subscription.keys,
        },
        JSON.stringify(payload),
      );
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        throw new WebPushGoneError("push subscription is gone");
      }
      throw error;
    }
  },
};
