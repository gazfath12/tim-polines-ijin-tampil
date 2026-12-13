import express, { type Express } from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { apiRouter } from "./modules/index.js";
import { apiRateLimiter } from "./middlewares/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

export function createApp(): Express {
  const app = express();

  const helmetFn =
    (helmet as unknown as { default?: typeof helmet }).default ?? helmet;
  const pinoHttpFn =
    (pinoHttp as unknown as { default?: typeof pinoHttp }).default ?? pinoHttp;

  app.disable("x-powered-by");
  app.use((helmetFn as unknown as () => express.RequestHandler)());
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      methods: ["GET", "POST", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(
    (
      pinoHttpFn as unknown as (opts: Record<string, unknown>) => express.RequestHandler
    )({
      logger,
      redact: ["req.headers.authorization", "req.headers.cookie"],
      autoLogging: env.NODE_ENV !== "test",
    }),
  );

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "phandu-api" });
  });

  app.use("/api/v1", apiRateLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
