export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
}

export interface PushSubscriptionInput {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushSubscriptionKeys {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

export interface NotificationsRepository {
  upsertSubscription(input: PushSubscriptionInput): Promise<PushSubscriptionRow>;
  deleteSubscriptionByEndpoint(
    userId: string,
    endpoint: string,
  ): Promise<void>;
  listSubscriptionsForUser(userId: string): Promise<PushSubscriptionRow[]>;
  deleteSubscriptionById(id: string): Promise<void>;
}

export interface PushSender {
  send(subscription: PushSubscriptionKeys, payload: PushPayload): Promise<void>;
}
