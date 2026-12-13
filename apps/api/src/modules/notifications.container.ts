import { supabaseNotificationsRepository } from "./notifications.repository.js";
import { NotificationsService } from "./notifications.service.js";
import { webPushSender } from "./webPushSender.js";

export const notificationsService = new NotificationsService(
  supabaseNotificationsRepository,
  webPushSender,
);
