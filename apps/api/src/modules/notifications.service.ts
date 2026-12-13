import type {
  NotificationsRepository,
  PushPayload,
  PushSender,
  PushSubscriptionRow,
} from "./notifications.types.js";
import { WebPushGoneError } from "./webPushSender.js";
import type {
  SubscribeInput,
  UnsubscribeInput,
} from "./notifications.schema.js";

export class NotificationsService {
  constructor(
    private readonly repository: NotificationsRepository,
    private readonly sender: PushSender,
  ) {}

  async subscribe(
    userId: string,
    input: SubscribeInput,
  ): Promise<PushSubscriptionRow> {
    return this.repository.upsertSubscription({
      userId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
    });
  }

  async unsubscribe(userId: string, input: UnsubscribeInput): Promise<void> {
    await this.repository.deleteSubscriptionByEndpoint(
      userId,
      input.endpoint,
    );
  }

  async notifyUser(userId: string, payload: PushPayload): Promise<void> {
    const subscriptions = await this.repository.listSubscriptionsForUser(userId);
    if (subscriptions.length === 0) {
      return;
    }

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await this.sender.send(
            {
              endpoint: subscription.endpoint,
              keys: { p256dh: subscription.p256dh, auth: subscription.auth },
            },
            payload,
          );
        } catch (error) {
          if (error instanceof WebPushGoneError) {
            await this.repository.deleteSubscriptionById(subscription.id);
            return;
          }
          console.error(
            `web push send failed for subscription ${subscription.id}: ${
              error instanceof Error ? error.message : "unknown error"
            }`,
          );
        }
      }),
    );
  }
}
