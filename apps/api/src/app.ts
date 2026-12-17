import cors from "cors";
import express from "express";
import helmet = require("helmet");
import { env } from "./config/env.js";
import { attachRequestId, globalErrorHandler, notFoundHandler } from "./middleware/error.js";
import { apiRateLimiter } from "./middleware/rateLimit.js";
import { v1Router } from "./routes/v1/index.js";

export function createApp() {
  const app = express();

  app.use(helmet.default());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
      credentials: true
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(attachRequestId);
  app.use("/api/v1", apiRateLimiter);

  app.use("/api/v1", v1Router);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
