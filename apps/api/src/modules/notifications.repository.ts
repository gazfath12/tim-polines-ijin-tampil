import { supabase } from "../config/supabase.js";
import type {
  NotificationsRepository,
  PushSubscriptionInput,
  PushSubscriptionRow,
} from "./notifications.types.js";

const TABLE = "push_subscriptions";

const COLUMNS = [
  "id",
  "user_id",
  "endpoint",
  "p256dh",
  "auth",
  "created_at",
].join(", ");

export const supabaseNotificationsRepository: NotificationsRepository = {
  async upsertSubscription(
    input: PushSubscriptionInput,
  ): Promise<PushSubscriptionRow> {
    const { data, error } = await supabase
      .from(TABLE)
      .upsert(
        {
          user_id: input.userId,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" },
      )
      .select(COLUMNS)
      .single();

    if (error) {
      throw new Error(`push_subscriptions upsert failed: ${error.message}`);
    }
    return data as unknown as PushSubscriptionRow;
  },

  async deleteSubscriptionByEndpoint(
    userId: string,
    endpoint: string,
  ): Promise<void> {
    const { error } = await supabase
      .from(TABLE)
      .delete()
      .eq("user_id", userId)
      .eq("endpoint", endpoint);

    if (error) {
      throw new Error(`push_subscriptions delete failed: ${error.message}`);
    }
  },

  async listSubscriptionsForUser(
    userId: string,
  ): Promise<PushSubscriptionRow[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select(COLUMNS)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`push_subscriptions lookup failed: ${error.message}`);
    }
    return (data ?? []) as unknown as PushSubscriptionRow[];
  },

  async deleteSubscriptionById(id: string): Promise<void> {
    const { error } = await supabase.from(TABLE).delete().eq("id", id);
    if (error) {
      throw new Error(`push_subscriptions delete by id failed: ${error.message}`);
    }
  },
};
