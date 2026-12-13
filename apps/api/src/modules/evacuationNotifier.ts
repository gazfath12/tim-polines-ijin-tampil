import type { NotificationsService } from "./notifications.service.js";
import type { EvacuationNotifier } from "./locations.service.js";

export function createEvacuationNotifier(
  notifications: NotificationsService,
): EvacuationNotifier {
  return {
    async notifyNewEvacuation(userId, input) {
      const prefix = input.isDemo ? "[SIMULASI DEMO] " : "";
      await notifications.notifyUser(userId, {
        title: `${prefix}Peringatan Zona Bahaya`,
        body: `${input.title}. Sumber: MAGMA Indonesia, PVMBG. PHANDU bukan kanal peringatan resmi PVMBG.`,
        url: "/emergency",
      });
    },
  };
}
