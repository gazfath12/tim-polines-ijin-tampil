import { describe, expect, it } from "vitest";
import { NotificationsService } from "../notifications.service.js";
import { WebPushGoneError } from "../webPushSender.js";
import type {
  NotificationsRepository,
  PushPayload,
  PushSender,
  PushSubscriptionInput,
  PushSubscriptionKeys,
  PushSubscriptionRow,
} from "../notifications.types.js";

const USER_ID = "33333333-3333-4333-8333-333333333333";

function row(overrides: Partial<PushSubscriptionRow> = {}): PushSubscriptionRow {
  return {
    id: "sub-1",
    user_id: USER_ID,
    endpoint: "https://push.example.com/abc",
    p256dh: "p256dh-key",
    auth: "auth-key",
    created_at: "2026-12-13T10:00:00.000Z",
    ...overrides,
  };
}

class FakeRepository implements NotificationsRepository {
  subscriptions: PushSubscriptionRow[] = [row()];
  upserted: PushSubscriptionInput[] = [];
  deletedEndpoints: Array<{ userId: string; endpoint: string }> = [];
  deletedIds: string[] = [];

  async upsertSubscription(
    input: PushSubscriptionInput,
  ): Promise<PushSubscriptionRow> {
    this.upserted.push(input);
    return row({ endpoint: input.endpoint, p256dh: input.p256dh, auth: input.auth });
  }

  async deleteSubscriptionByEndpoint(userId: string, endpoint: string) {
    this.deletedEndpoints.push({ userId, endpoint });
  }

  async listSubscriptionsForUser(): Promise<PushSubscriptionRow[]> {
    return this.subscriptions;
  }

  async deleteSubscriptionById(id: string): Promise<void> {
    this.deletedIds.push(id);
  }
}

class FakeSender implements PushSender {
  sent: Array<{ subscription: PushSubscriptionKeys; payload: PushPayload }> = [];
  error: Error | null = null;

  async send(
    subscription: PushSubscriptionKeys,
    payload: PushPayload,
  ): Promise<void> {
    if (this.error) {
      throw this.error;
    }
    this.sent.push({ subscription, payload });
  }
}

function build() {
  const repository = new FakeRepository();
  const sender = new FakeSender();
  return { repository, sender, service: new NotificationsService(repository, sender) };
}

describe("NotificationsService.subscribe", () => {
  it("stores the endpoint and keys for the user", async () => {
    const { repository, service } = build();

    await service.subscribe(USER_ID, {
      endpoint: "https://push.example.com/abc",
      keys: { p256dh: "p", auth: "a" },
    });

    expect(repository.upserted[0]).toEqual({
      userId: USER_ID,
      endpoint: "https://push.example.com/abc",
      p256dh: "p",
      auth: "a",
    });
  });
});

describe("NotificationsService.unsubscribe", () => {
  it("deletes by user and endpoint", async () => {
    const { repository, service } = build();

    await service.unsubscribe(USER_ID, {
      endpoint: "https://push.example.com/abc",
    });

    expect(repository.deletedEndpoints[0]).toEqual({
      userId: USER_ID,
      endpoint: "https://push.example.com/abc",
    });
  });
});

describe("NotificationsService.notifyUser", () => {
  it("sends the payload to every subscription", async () => {
    const { repository, sender, service } = build();
    repository.subscriptions = [
      row(),
      row({ id: "sub-2", endpoint: "https://push.example.com/def" }),
    ];

    await service.notifyUser(USER_ID, {
      title: "Peringatan",
      body: "Zona bahaya",
      url: "/emergency",
    });

    expect(sender.sent).toHaveLength(2);
    expect(sender.sent[0]?.payload.url).toBe("/emergency");
  });

  it("does nothing when the user has no subscriptions", async () => {
    const { repository, sender, service } = build();
    repository.subscriptions = [];

    await service.notifyUser(USER_ID, {
      title: "Peringatan",
      body: "Zona bahaya",
      url: "/emergency",
    });

    expect(sender.sent).toHaveLength(0);
  });

  it("deletes gone subscriptions on 404/410", async () => {
    const { repository, sender, service } = build();
    sender.error = new WebPushGoneError("gone");

    await service.notifyUser(USER_ID, {
      title: "Peringatan",
      body: "Zona bahaya",
      url: "/emergency",
    });

    expect(repository.deletedIds).toEqual(["sub-1"]);
  });

  it("keeps subscriptions on other send errors", async () => {
    const { repository, sender, service } = build();
    sender.error = new Error("network");

    await service.notifyUser(USER_ID, {
      title: "Peringatan",
      body: "Zona bahaya",
      url: "/emergency",
    });

    expect(repository.deletedIds).toEqual([]);
  });
});
