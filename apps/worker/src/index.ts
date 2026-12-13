import { runScheduledSync } from "./sync.js";
import type { Env } from "./types.js";

export default {
  async fetch(): Promise<Response> {
    return Response.json({ status: "ok", service: "phandu-worker" });
  },

  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<void> {
    ctx.waitUntil(runScheduledSync(env));
  },
} satisfies ExportedHandler<Env>;
