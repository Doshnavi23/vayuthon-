import { rateLimit } from "express-rate-limit";
import { sendError } from "../utils/http.js";

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => {
    sendError(res, 429, "RATE_LIMITED", "Too many requests. Please slow down and try again.");
  }
});

export const strictMetaRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => {
    sendError(res, 429, "RATE_LIMITED", "Rate limit exceeded for metadata/auth endpoint.");
  }
});
